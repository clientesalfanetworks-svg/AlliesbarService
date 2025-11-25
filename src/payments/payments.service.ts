import { Injectable, Logger, BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';
import { CreatePaymentDto } from './dto/create-payment.dto';
import Stripe from 'stripe';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { randomBytes } from 'crypto';
import { DbStatus, Status } from '@prisma/client';
import { ClientService } from '../client/client.service';
import { MailService } from 'src/mail/mail.service';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private stripe: Stripe;

  private readonly PLAN_PRICES = {
    monthly: 250,
  };

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
    private clientService: ClientService,
    private mailService: MailService,
  ) {
    const stripeSecretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
    if (!stripeSecretKey) {
      throw new Error('STRIPE_SECRET_KEY no está configurada');
    }
    this.stripe = new Stripe(stripeSecretKey, {
      apiVersion: '2025-10-29.clover',
    });
  }

  async create(createPaymentDto: CreatePaymentDto) {
    try {
      const { client_id, new_client, plan_type } = createPaymentDto;

      if (!client_id && !new_client) {
        throw new BadRequestException('Debe proporcionar client_id o new_client');
      }

      let clientName = '';
      let clientEmail = '';
      let isNewClient = false;

      if (client_id) {
        const client = await this.prisma.client.findUnique({
          where: { id: client_id },
        });

        if (!client) {
          throw new NotFoundException('Cliente no encontrado');
        }

        clientName = client.name;
        clientEmail = client.email;
      } else if (new_client) {
        // ✅ VALIDAR EMAIL, WHATSAPP y NOMBRE ANTES DE CREAR CHECKOUT
        
        // Verificar si el email ya existe
        const existingClientByEmail = await this.prisma.client.findUnique({
          where: { email: new_client.email },
        });

        if (existingClientByEmail) {
          this.logger.error(`Attempted registration with duplicate email: ${new_client.email}`);
          throw new ConflictException(
            `There is already a registered customer with the email: ${new_client.email}`
          );
        }

        //verificar si el nombre ya existe
        const existingClientByName = await this.prisma.client.findFirst({
          where: { name: new_client.name },
        });

        if (existingClientByName) {
          this.logger.error(`Attempted registration with duplicate name: ${new_client.name}`);
          throw new ConflictException(
            `There is already a registered customer with the name: ${new_client.name}`
          );
        }

        // Verificar si el whatsapp ya existe
        const existingClientByWhatsapp = await this.prisma.client.findFirst({
          where: { whatsapp: new_client.whatsapp },
        });

        if (existingClientByWhatsapp) {
          this.logger.error(`Attempted registration with duplicate WhatsApp: ${new_client.whatsapp}`);
          throw new ConflictException(
            `There is already a registered customer with the WhatsApp: ${new_client.whatsapp}`
          );
        }

        clientName = new_client.name;
        clientEmail = new_client.email;
        isNewClient = true;
      }

      const amount = this.PLAN_PRICES[plan_type];
      const daysToAdd = 30;

      // Crear el precio de suscripción
      const price = await this.stripe.prices.create({
        unit_amount: Math.round(amount * 100),
        currency: 'usd',
        recurring: { interval: 'month' },
        product_data: {
          name: `Suscripción Mensual - AlliesBar`,
        },
      });

      // Crear Checkout Session (SOLO suscripción)
      const session = await this.stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        customer_email: clientEmail,
        mode: 'subscription',
        line_items: [{ price: price.id, quantity: 1 }],
        success_url: `${this.configService.get('FRONTEND_URL')}/payment?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${this.configService.get('FRONTEND_URL')}/payment?cancel`,
        metadata: {
          client_id: client_id?.toString() || 'NEW',
          plan_type,
          days: daysToAdd.toString(),
          is_new_client: isNewClient.toString(),
          ...(isNewClient && new_client && {
            new_client_name: new_client.name,
            new_client_email: new_client.email,
            new_client_country_code: new_client.country_code,
            new_client_whatsapp: new_client.whatsapp,
            new_client_address: new_client.address,
            new_client_city: new_client.city,
          }),
        },
      });

      this.logger.log(`Checkout Session creado: ${session.id}`);

      return {
        success: true,
        checkoutUrl: session.url,
        sessionId: session.id,
        amount,
        currency: 'usd',
        plan_type,
        days: daysToAdd,
        is_new_client: isNewClient,
      };
    } catch (error) {
      this.logger.error(`Error al crear Checkout Session: ${error.message}`);
      throw error;
    }
  }

  async confirmPayment(sessionId: string) {
    try {
      const session = await this.stripe.checkout.sessions.retrieve(sessionId, {
        expand: ['subscription', 'payment_intent'],
      });

      if (session.payment_status === 'paid' || session.status === 'complete') {
        if (!session.metadata) {
          throw new BadRequestException('No metadata found in session');
        }

        const { client_id, days, plan_type, is_new_client } = session.metadata;

        const currentDate = new Date();
        const validityDate = new Date(currentDate.getTime() + parseInt(days) * 24 * 60 * 60 * 1000);
        const license = `LIC-${randomBytes(16).toString('hex').toUpperCase()}`;
        const validityTime = currentDate.toTimeString().split(' ')[0];

        const stripeCustomerId = session.customer as string;
        const stripeSubscriptionId = typeof session.subscription === 'string'
          ? session.subscription
          : session.subscription?.id || null;

        // Obtener el método de pago real
        let paymentMethod = 'CARD';
        if (session.payment_intent) {
          const paymentIntentId = typeof session.payment_intent === 'string'
            ? session.payment_intent
            : session.payment_intent.id;

          const paymentIntent = await this.stripe.paymentIntents.retrieve(paymentIntentId, {
            expand: ['payment_method'],
          });

          if (paymentIntent.payment_method && typeof paymentIntent.payment_method !== 'string') {
            const pmType = paymentIntent.payment_method.type.toUpperCase();
            paymentMethod = pmType === 'CARD' ? 'CARD' : pmType;
          }
        }

        let finalClientId: number;

        if (is_new_client === 'true') {
          this.logger.log('Creando nuevo cliente después del pago exitoso...');
          const userDefault = await this.prisma.super.findFirst({
            where: { username: 'Sytem default' },
          });

          if (!userDefault) {
            throw new NotFoundException('user System default no found');
          }

          const newClient = await this.clientService.create(
            {
              name: session.metadata.new_client_name,
              email: session.metadata.new_client_email,
              username: session.metadata.new_client_name,
              country_code: session.metadata.new_client_country_code,
              whatsapp: session.metadata.new_client_whatsapp,
              address: session.metadata.new_client_address,
              city: session.metadata.new_client_city,
              validity_date: validityDate.toISOString().split('T')[0],
              validity_time: validityTime,
              method_payment: paymentMethod,
              date_payment: currentDate.toISOString().split('T')[0],
              statusClient: Status.ACTIVE,
              stripe_customer_id: stripeCustomerId,
              stripe_subscription_id: stripeSubscriptionId || undefined,
            },
            userDefault.id,
          );

          finalClientId = (newClient as any).id;
          this.logger.log(`Cliente creado con ID: ${finalClientId}`);
        } else {
          finalClientId = parseInt(client_id);

          await this.prisma.client.update({
            where: { id: finalClientId },
            data: {
              license,
              validity_date: validityDate,
              validity_time: validityTime,
              method_payment: paymentMethod,
              date_payment: currentDate,
              statusClient: Status.ACTIVE,
              stripe_customer_id: stripeCustomerId,
              stripe_subscription_id: stripeSubscriptionId,
            },
          });
        }

        this.logger.log(`Suscripción activada para cliente ${finalClientId}`);

        return {
          success: true,
          status: session.payment_status,
          client_id: finalClientId,
          license,
          validity_date: validityDate,
          plan_type,
          message: 'Suscripción activada exitosamente',
        };
      }

      return {
        success: false,
        status: session.payment_status,
        message: 'Pago pendiente o fallido',
      };
    } catch (error) {
      this.logger.error(`Error al confirmar pago: ${error.message}`);
      throw error;
    }
  }

  // Cancelar suscripción (no eliminar cliente)
  async cancelSubscription(clientId: number) {
    const client = await this.prisma.client.findUnique({
      where: { id: clientId },
    });

    if (!client || !client.stripe_subscription_id) {
      throw new NotFoundException('Cliente o suscripción no encontrada');
    }

    // Cancelar en Stripe (al final del período actual)
    await this.stripe.subscriptions.cancel(client.stripe_subscription_id);

    // Actualizar estado del cliente
    await this.prisma.client.update({
      where: { id: clientId },
      data: {
        statusClient: Status.INACTIVE,
        validity_date: new Date(),
        validity_time: new Date().toTimeString().split(' ')[0],
      },
    });

    await this.mailService.sendLicenseExpiredEmail(client.email, client.name, client.updatedAt);
    this.logger.log(`Suscripción cancelada para cliente ${clientId}`);

    return {
      success: true,
      message: 'Suscripción cancelada. El acceso permanecerá activo hasta el final del período de facturación.',
    };
  }

  // Reactivar suscripción (crear una nueva)
  async reactivateSubscription(clientId: number) {
    const client = await this.prisma.client.findUnique({
      where: { id: clientId },
    });

    if (!client) {
      throw new NotFoundException('Cliente no encontrado');
    }

    // Crear nuevo checkout para reactivar
    const createDto: CreatePaymentDto = {
      client_id: clientId,
      plan_type: 'monthly',
    };

    return this.create(createDto);
  }

  async handleStripeWebhook(signature: string, rawBody: Buffer) {
    const webhookSecret = this.configService.get<string>('STRIPE_WEBHOOK_SECRET');

    if (!webhookSecret) {
      throw new Error('STRIPE_WEBHOOK_SECRET no está configurada');
    }

    let event: Stripe.Event;

    try {
      event = this.stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
    } catch (err) {
      this.logger.error(`Webhook signature verification failed: ${err.message}`);
      throw new BadRequestException(`Webhook Error: ${err.message}`);
    }

    this.logger.log(`Webhook recibido: ${event.type}`);

    switch (event.type) {
      case 'checkout.session.completed':
        const session = event.data.object as Stripe.Checkout.Session;
        await this.confirmPayment(session.id);
        break;

      case 'invoice.payment_succeeded':
        const invoice = event.data.object as Stripe.Invoice;
        await this.handleInvoicePaymentSucceeded(invoice);
        break;

      case 'invoice.payment_failed':
        const failedInvoice = event.data.object as Stripe.Invoice;
        await this.handleInvoicePaymentFailed(failedInvoice);
        break;

      case 'customer.subscription.deleted':
        const deletedSubscription = event.data.object as Stripe.Subscription;
        await this.handleSubscriptionDeleted(deletedSubscription);
        break;

      case 'customer.subscription.updated':
        const updatedSubscription = event.data.object as Stripe.Subscription;
        await this.handleSubscriptionUpdated(updatedSubscription);
        break;
    }

    return { received: true };
  }

  private async handleInvoicePaymentSucceeded(invoice: Stripe.Invoice) {
    const subscriptionId = (invoice as any).subscription as string;
    if (!subscriptionId) return;

    const client = await this.prisma.client.findFirst({
      where: { stripe_subscription_id: subscriptionId },
    });

    if (!client) {
      this.logger.warn(`Cliente no encontrado para subscription: ${subscriptionId}`);
      return;
    }

    const isFirstInvoice = invoice.billing_reason === 'subscription_create';

    if (isFirstInvoice) {
      this.logger.log(`Primera factura para cliente ${client.id}. No se envía correo (ya recibió bienvenida).`);
      return;
    }

    // Solo enviar correo si es una renovación
    const currentDate = new Date();
    const newValidityDate = new Date(currentDate.getTime() + 30 * 24 * 60 * 60 * 1000);

    await this.prisma.client.update({
      where: { id: client.id },
      data: {
        validity_date: newValidityDate,
        date_payment: currentDate,
        statusClient: Status.ACTIVE,
      },
    });

    // Enviar correo de renovación exitosa
    const amount = (invoice.amount_paid || 0) / 100;
    const currency = invoice.currency || 'usd';
    const invoiceUrl = invoice.hosted_invoice_url || undefined;

    await this.mailService.sendPaymentSucceededEmail(
      client.email,
      client.name,
      amount,
      currency,
      newValidityDate,
      invoiceUrl
    );

    this.logger.log(`Suscripción renovada para cliente ${client.id} hasta ${newValidityDate}. Correo enviado.`);
  }

  private async handleInvoicePaymentFailed(invoice: Stripe.Invoice) {
    const subscriptionId = (invoice as any).subscription as string;
    if (!subscriptionId) return;

    const client = await this.prisma.client.findFirst({
      where: { stripe_subscription_id: subscriptionId },
    });

    if (!client) return;

    await this.prisma.client.update({
      where: { id: client.id },
      data: {
        statusClient: Status.INACTIVE,
      },
    });

    this.logger.warn(`Pago fallido para cliente ${client.id}. Cliente desactivado.`);
  }

  private async handleSubscriptionDeleted(subscription: Stripe.Subscription) {
    const client = await this.prisma.client.findFirst({
      where: { stripe_subscription_id: subscription.id },
    });

    if (!client) return;

    await this.prisma.client.update({
      where: { id: client.id },
      data: {
        statusClient: Status.INACTIVE,
        db_status: DbStatus.SUSPENDED,
        stripe_subscription_id: null,
      },
    });
    await this.mailService.sendLicenseExpiredEmail(client.email, client.name, client.updatedAt);
    this.logger.log(`Suscripción cancelada para cliente ${client.id}. Cliente desactivado.`);
  }

  private async handleSubscriptionUpdated(subscription: Stripe.Subscription) {
    const client = await this.prisma.client.findFirst({
      where: { stripe_subscription_id: subscription.id },
    });

    if (!client) return;

    if (subscription.status === 'canceled' || subscription.status === 'paused') {
      await this.prisma.client.update({
        where: { id: client.id },
        data: { statusClient: Status.INACTIVE },
      });
      await this.mailService.sendLicenseExpiredEmail(client.email, client.name, client.updatedAt);
    } else if (subscription.status === 'active') {
      await this.prisma.client.update({
        where: { id: client.id },
        data: { statusClient: Status.ACTIVE },
      });
    }

    this.logger.log(`Suscripción actualizada para cliente ${client.id}. Estado: ${subscription.status}`);
  }
}