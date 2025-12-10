import { MailerModule } from '@nestjs-modules/mailer';
import { Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { LicenseService } from './service/license.service';
import { WelcomeService } from './service/welcome.service';
import { FailedPaymentService } from './service/failed-payment.service';
import { PaymentSucceededService } from './service/payment-succeeded.service';
import { SubscriptionCancelledService } from './service/subscription-cancelled.service';
import { SubscriptionReactivatedService } from './service/subscription-reactivated.service';

@Module({
  imports: [
    MailerModule.forRoot({
      transport: {
        host: process.env.EMAIL_HOST,
        port: parseInt(process.env.EMAIL_PORT ?? "") || 587,
        ignoreTLS: false,
        secure: false,           // use STARTTLS on port 587
        requireTLS: true,       // force STARTTLS handshake
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD, // debe ser app-password si usas 2FA
        },
        tls: {
          // opcional durante pruebas locales; quitar en prod si no es necesario
          rejectUnauthorized: false,
        },
      },
      defaults: {
        from: `"Alliesbar" <${process.env.EMAIL_USER}>`,
      },
      preview: true,
    }),
  ],
  providers: [
    MailService,
    LicenseService,
    WelcomeService,
    FailedPaymentService,
    PaymentSucceededService,
    SubscriptionCancelledService,
    SubscriptionReactivatedService
  ],
  exports: [
    MailService,
    LicenseService,
    WelcomeService,
    FailedPaymentService,
    PaymentSucceededService,
    SubscriptionCancelledService,
    SubscriptionReactivatedService
  ],
})
export class MailModule { }
