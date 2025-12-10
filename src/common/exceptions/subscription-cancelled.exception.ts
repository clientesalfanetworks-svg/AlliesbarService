import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Custom exception for when a client's subscription is cancelled.
 * Returns 402 (Payment Required) status code so the frontend can handle it
 * and redirect the user to the payment reactivation page.
 */
export class SubscriptionCancelledException extends HttpException {
  constructor(
    clientId: number,
    message: string = 'Your subscription has been cancelled',
    plan_type:string | null,
  ) {
    super(
      {
        statusCode: HttpStatus.PAYMENT_REQUIRED, // 402
        message,
        error: 'Subscription Cancelled',
        clientId,
        reactivationUrl: `${process.env.FRONTEND_URL || 'https://alliesbar.com'}/reactivate-subscription`,
        plan_type,
    },
      HttpStatus.PAYMENT_REQUIRED,
    );
  }
}
