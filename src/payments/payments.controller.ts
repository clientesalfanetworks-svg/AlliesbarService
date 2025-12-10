import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  UseGuards,
  NotFoundException,
  Headers,
  RawBodyRequest,
  Req,
  BadRequestException,
  Delete,
  ParseIntPipe,
} from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { Request } from 'express';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) { }

  @Post('checkout')
  async create(@Body() createPaymentDto: CreatePaymentDto) {
    const response = await this.paymentsService.create(createPaymentDto);
    if (response['status'] === 404) {
      throw new NotFoundException(response['message']);
    }
    return response;
  }

  @Get('confirm/:sessionId')
  confirmPayment(@Param('sessionId') sessionId: string) {
    return this.paymentsService.confirmPayment(sessionId);
  }

  // Webhook de Stripe
  @Post('webhook')
  async handleWebhook(
    @Headers('stripe-signature') signature: string,
    @Req() req: RawBodyRequest<Request>,
  ) {
    if (!signature) {
      throw new BadRequestException('Missing stripe-signature header');
    }

    if (!req.rawBody) {
      throw new BadRequestException('Missing raw body in request');
    }
    return this.paymentsService.handleStripeWebhook(signature, req.rawBody);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Delete('subscription/cancel/')
  cancelSubscription(@Req() req: any) {
    return this.paymentsService.cancelSubscription(req.user.clientId);
  }

  @Post('subscription/reactivate/:clientId')
  reactivateSubscription(
    @Param('clientId', ParseIntPipe) clientId: number,
    @Body() body: { plan_type?: 'monthly' | 'yearly' }
  ) {
    const planType = body.plan_type || 'monthly';
    return this.paymentsService.reactivateSubscription(clientId, planType);
  }
}