import { MailerService } from "@nestjs-modules/mailer";
import { Injectable } from "@nestjs/common";

@Injectable()
export class SubscriptionReactivatedService {
    constructor(private mailerService: MailerService) { }

    async sendSubscriptionReactivatedEmail(
        email: string,
        clientName: string,
        planType: string,
        nextBillingDate: Date,
        amount: number,
        currency: string
    ) {
        try {
            await this.mailerService.sendMail({
                to: email,
                subject: `Welcome Back! Subscription Reactivated — ${clientName}`,
                html: this.buildSubscriptionReactivatedTemplate(
                    clientName,
                    planType,
                    nextBillingDate,
                    amount,
                    currency
                ),
            });
        } catch (error) {
            console.error('Error sending subscription reactivated email:', error);
            throw error;
        }
    }

    private buildSubscriptionReactivatedTemplate(
        clientName: string,
        planType: string,
        nextBillingDate: Date,
        amount: number,
        currency: string
    ): string {
        const formattedAmount = `${currency.toUpperCase()} $${amount.toFixed(2)}`;
        const nextBillingDateStr = new Date(nextBillingDate).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        const planLabel = planType === 'yearly' ? 'Annual' : 'Monthly';

        return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Subscription Reactivated</title>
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
    .detail-box{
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
      padding:12px 0;
      border-bottom:1px solid #e2e8f0;
      gap:16px;
    }
    .detail-row:last-child{ border-bottom:none; }
    .detail-label{ 
      color:var(--muted); 
      font-size:14px; 
      flex-shrink:0;
      min-width:120px;
    }
    .detail-value{ 
      font-weight:600; 
      color:var(--navy-dark); 
      text-align:right;
      word-break:break-word;
    }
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
      <h1 class="title">Welcome Back!</h1>
    </div>

    <div class="card">
      <p class="lead">
        Hello,
      </p>

      <div class="success-badge">
        <div class="success-icon">🎉</div>
        <div class="success-content">
          <div class="success-title">Your subscription is now active!</div>
          <p style="margin:4px 0 0; font-size:14px; color:var(--muted);">
            You're all set to continue using Alliesbar.
          </p>
        </div>
      </div>

      <p style="font-size:15px; line-height:1.7;">
        Great news! Your <strong>${clientName}</strong> subscription has been successfully reactivated. 
        You now have full access to all features and your data is ready to go.
      </p>

      <div class="detail-box">
        <div class="detail-row">
          <span class="detail-label">Account</span>
          <span class="detail-value">${clientName}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Plan Type</span>
          <span class="detail-value">${planLabel} Plan</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Amount</span>
          <span class="detail-value amount">${formattedAmount}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Next Billing Date</span>
          <span class="detail-value">${nextBillingDateStr}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Status</span>
          <span class="detail-value" style="color:var(--success);">Active</span>
        </div>
      </div>

      <div class="info-box">
        <strong>What's included in your plan:</strong>
        <ul style="margin:8px 0 0; padding-left:20px; color:var(--muted);">
          <li>Full access to all Alliesbar features</li>
          <li>Unlimited inventory management</li>
          <li>Real-time reporting and analytics</li>
          <li>Priority customer support</li>
        </ul>
      </div>

      <div class="features">
        <p style="margin:0 0 12px; font-weight:600; color:var(--navy-dark);">
          Your subscription benefits:
        </p>
        <div class="feature">
          <span class="feature-icon">✓</span>
          <span style="color:var(--muted); font-size:14px;">
            All your data has been preserved
          </span>
        </div>
        <div class="feature">
          <span class="feature-icon">✓</span>
          <span style="color:var(--muted); font-size:14px;">
            Automatic renewals on ${nextBillingDateStr}
          </span>
        </div>
        <div class="feature">
          <span class="feature-icon">✓</span>
          <span style="color:var(--muted); font-size:14px;">
            ${planType === 'yearly' ? '5% discount on annual billing' : 'Flexible monthly billing'}
          </span>
        </div>
      </div>

      <div style="text-align:center; margin:24px 0;">
        <a href="https://dev.alliesbar.com" class="button">
          Access Your Dashboard
        </a>
      </div>

      <p style="margin-top:24px; font-size:14px; color:var(--muted);">
        Thank you for choosing Alliesbar! If you have any questions, our support team is here to help.
      </p>

      <div class="footer">
        <p style="margin:0;">
          © ${new Date().getFullYear()} Alliesbar. All rights reserved.
        </p>
        <p style="margin:8px 0 0;">
          This is an automated message. Please do not reply to this email.
        </p>
      </div>
    </div>
  </div>
</body>
</html>
        `;
    }
}
