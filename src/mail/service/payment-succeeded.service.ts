import { MailerService } from "@nestjs-modules/mailer";
import { Injectable } from "@nestjs/common";

@Injectable()
export class PaymentSucceededService {
    constructor(private mailerService: MailerService) { }

    async sendPaymentSucceededEmail(
        email: string,
        clientName: string,
        amount: number,
        currency: string,
        nextBillingDate: Date,
        invoiceUrl?: string
    ) {
        try {
            await this.mailerService.sendMail({
                to: email,
                subject: `Payment Successful — ${clientName} Subscription Renewed`,
                html: this.buildPaymentSucceededTemplate(clientName, amount, currency, nextBillingDate, invoiceUrl),
            });
        } catch (error) {
            console.error('Error sending payment success email:', error);
            throw error;
        }
    }

    private buildPaymentSucceededTemplate(
        clientName: string,
        amount: number,
        currency: string,
        nextBillingDate: Date,
        invoiceUrl?: string
    ): string {
        const formattedAmount = `${currency.toUpperCase()} $${amount.toFixed(2)}`;
        const nextBillingDateStr = new Date(nextBillingDate).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });

        return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Payment Successful</title>
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root{
      --gold:#eab308;
      --gold-light:#fef9e7;
      --navy:#0f3460;
      --navy-dark:#0b2545;
      --light:#ffffff;
      --text-dark:#0f1724;
      --muted:#6c757d;
      --success:#16a34a;
      --success-light:#dcfce7;
    }
    body{
      margin:0;
      font-family:'Poppins',sans-serif;
      background:#f4f7ff;
      color:var(--text-dark);
      -webkit-font-smoothing:antialiased;
    }
    .container{
      max-width:650px;
      margin:36px auto;
      padding:0;
    }
    .header{
      background:linear-gradient(135deg,var(--success),#15803d);
      padding:26px;
      text-align:center;
      border-radius:12px 12px 0 0;
    }
    .logo{ width:72px; height:72px; margin:0 auto 8px; }
    .title{ color:#fff; font-size:22px; margin:0; font-weight:600; }
    .card{
      background:var(--light);
      border-radius:0 0 12px 12px;
      padding:28px;
      box-shadow:0 10px 30px rgba(11,37,69,0.06);
    }
    .lead{ font-size:16px; color:var(--muted); line-height:1.6; margin:0 0 18px; }
    .success-badge{
      background:var(--success-light);
      border-left:4px solid var(--success);
      padding:16px 20px;
      border-radius:8px;
      margin:18px 0;
      display:flex;
      align-items:center;
      gap:12px;
    }
    .success-icon{
      width:48px;
      height:48px;
      background:var(--success);
      border-radius:50%;
      display:flex;
      align-items:center;
      justify-content:center;
      color:white;
      font-size:24px;
      flex-shrink:0;
    }
    .success-content{ flex:1; }
    .success-title{
      color:var(--success);
      font-weight:600;
      font-size:16px;
      margin:0 0 4px;
    }
    .payment-details{
      background:#f8fafc;
      border:1px solid #e2e8f0;
      padding:20px;
      border-radius:10px;
      margin:18px 0;
    }
    .detail-row{
      display:flex;
      justify-content:space-between;
      align-items:center;
      padding:10px 0;
      border-bottom:1px solid #e2e8f0;
    }
    .detail-row:last-child{ border-bottom:none; }
    .detail-label{ color:var(--muted); font-size:14px; }
    .detail-value{ font-weight:600; color:var(--navy-dark); }
    .amount{ font-size:20px; color:var(--success); }
    .info-box{
      background:#eff6ff;
      border:1px solid #bfdbfe;
      padding:16px;
      border-radius:10px;
      margin:18px 0;
    }
    .info-box strong{ color:var(--navy-dark); }
    .button{
      display:inline-block;
      background:linear-gradient(90deg,var(--navy),var(--navy-dark));
      color:var(--light);
      text-decoration:none;
      padding:14px 32px;
      border-radius:8px;
      font-weight:600;
      margin-top:12px;
      transition:transform 0.2s;
    }
    .button:hover{ transform:translateY(-2px); }
    .button-secondary{
      background:transparent;
      border:2px solid var(--navy);
      color:var(--navy);
    }
    .button-secondary:hover{
      background:var(--navy);
      color:white;
    }
    .features{
      background:#f8fafc;
      padding:20px;
      border-radius:10px;
      margin:18px 0;
    }
    .feature{
      display:flex;
      align-items:flex-start;
      margin-bottom:12px;
    }
    .feature:last-child{ margin-bottom:0; }
    .feature-icon{
      color:var(--success);
      font-size:18px;
      margin-right:10px;
      margin-top:2px;
    }
    .footer{ margin-top:22px; color:var(--muted); font-size:13px; text-align:center; }
    @media (max-width:600px){
      .container{ padding:0 16px; margin:20px auto; }
      .card{ padding:20px; }
      .detail-row{ flex-direction:column; align-items:flex-start; gap:6px; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <img src="https://dev.alliesbar.com/copa.ico" alt="Alliesbar" class="logo" />
      <h1 class="title">Payment Successful!</h1>
    </div>

    <div class="card">
      <p class="lead">
        Hello,
      </p>

      <div class="success-badge">
        <div class="success-icon">✓</div>
        <div class="success-content">
          <div class="success-title">Payment Processed Successfully</div>
          <p style="margin:0; color:var(--muted); font-size:14px;">
            Your subscription for <strong>${clientName}</strong> has been renewed.
          </p>
        </div>
      </div>

      <p class="lead">
        Thank you for your continued trust in Alliesbar. Your payment has been processed successfully, 
        and your subscription is now active for another 30 days.
      </p>

      <div class="payment-details">
        <div class="detail-row">
          <span class="detail-label">Amount Paid</span>
          <span class="detail-value amount">${formattedAmount}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Payment Date</span>
          <span class="detail-value">${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Next Billing Date</span>
          <span class="detail-value">${nextBillingDateStr}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Subscription Status</span>
          <span class="detail-value" style="color:var(--success);">● Active</span>
        </div>
      </div>

      <div class="features">
        <p style="margin:0 0 16px; font-weight:600; color:var(--navy-dark);">
          What's included in your subscription:
        </p>
        
        <div class="feature">
          <span class="feature-icon">✓</span>
          <span style="color:var(--muted);">Full access to inventory management system</span>
        </div>

        <div class="feature">
          <span class="feature-icon">✓</span>
          <span style="color:var(--muted);">Real-time analytics and reporting</span>
        </div>

        <div class="feature">
          <span class="feature-icon">✓</span>
          <span style="color:var(--muted);">Multi-location support</span>
        </div>

        <div class="feature">
          <span class="feature-icon">✓</span>
          <span style="color:var(--muted);">Priority customer support</span>
        </div>

        <div class="feature">
          <span class="feature-icon">✓</span>
          <span style="color:var(--muted);">Automatic backups and security updates</span>
        </div>
      </div>

      <div class="info-box">
        <p style="margin:0 0 8px;">
          💡 <strong>Automatic Renewal:</strong>
        </p>
        <p style="margin:0; color:var(--muted); font-size:14px;">
          Your subscription will automatically renew on <strong>${nextBillingDateStr}</strong>. 
          You can manage your subscription or update payment methods anytime from your account settings.
        </p>
      </div>

      <center style="margin-top:24px; display:flex; gap:12px; justify-content:center; flex-wrap:wrap;">
        ${invoiceUrl ? `<a href="${invoiceUrl}" class="button button-secondary">View Invoice</a>` : ''}
        <a href="https://alliesbar.com/dashboard" class="button">Go to Dashboard</a>
      </center>

      <p style="margin-top:24px; font-size:14px; color:var(--muted);">
        Need help or have questions? Contact our support team at 
        <a href="mailto:support@alliesbar.com" style="color:var(--navy);">support@alliesbar.com</a>
      </p>

      <div class="footer">
        <p>This is an automatic notification from Alliesbar.</p>
        <p>&copy; ${new Date().getFullYear()} Alliesbar — Inventory Management System</p>
        <p style="margin-top:8px;">
          <a href="https://alliesbar.com/billing" style="color:var(--navy); text-decoration:none;">Manage Subscription</a> | 
          <a href="https://alliesbar.com/terms" style="color:var(--navy); text-decoration:none;">Terms of Service</a>
        </p>
      </div>
    </div>
  </div>
</body>
</html>
`;
    }
}