import { MailerService } from "@nestjs-modules/mailer";
import { Injectable } from "@nestjs/common";

@Injectable()
export class SubscriptionCancelledService {
    constructor(private mailerService: MailerService) { }

    async sendSubscriptionCancelledEmail(
        email: string,
        clientName: string,
        endDate: Date,
        reactivationUrl?: string
    ) {
        try {
            await this.mailerService.sendMail({
                to: email,
                subject: `Subscription Cancelled — ${clientName}`,
                html: this.buildSubscriptionCancelledTemplate(clientName, endDate, reactivationUrl),
            });
        } catch (error) {
            console.error('Error sending subscription cancelled email:', error);
            throw error;
        }
    }

    private buildSubscriptionCancelledTemplate(
        clientName: string,
        endDate: Date,
        reactivationUrl?: string
    ): string {
        const endDateStr = new Date(endDate).toLocaleDateString('en-US', {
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
  <title>Subscription Cancelled</title>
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
      --warning:#f59e0b;
      --warning-light:#fef3c7;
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
      background:linear-gradient(135deg,var(--warning),#ea580c);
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
    .warning-badge{
      background:var(--warning-light);
      border-left:4px solid var(--warning);
      padding:16px 20px;
      border-radius:8px;
      margin:18px 0;
      display:flex;
      align-items:center;
      gap:12px;
    }
    .warning-icon{
      width:48px;
      height:48px;
      background:var(--warning);
      border-radius:50%;
      display:flex;
      align-items:center;
      justify-content:center;
      color:white;
      font-size:24px;
      flex-shrink:0;
    }
    .warning-content{ flex:1; }
    .warning-title{
      color:var(--warning);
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
      color:var(--navy);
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
      <h1 class="title">Subscription Cancelled</h1>
    </div>

    <div class="card">
      <p class="lead">
        Hello,
      </p>

      <div class="warning-badge">
        <div class="warning-icon">⚠</div>
        <div class="warning-content">
          <div class="warning-title">Your subscription has been cancelled</div>
          <p style="margin:4px 0 0; font-size:14px; color:var(--muted);">
            Your access will continue until the end of your billing period.
          </p>
        </div>
      </div>

      <p style="font-size:15px; line-height:1.7;">
        We're sorry to see you go. Your <strong>${clientName}</strong> subscription has been cancelled, 
        but you'll still have full access to all features until <strong>${endDateStr}</strong>.
      </p>

      <div class="detail-box">
        <div class="detail-row">
          <span class="detail-label">Account</span>
          <span class="detail-value">${clientName}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Access until</span>
          <span class="detail-value">${endDateStr}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Status</span>
          <span class="detail-value" style="color:var(--warning);">Cancelled</span>
        </div>
      </div>

      <div class="info-box">
        <strong>What happens next?</strong>
        <ul style="margin:8px 0 0; padding-left:20px; color:var(--muted);">
          <li>You can continue using Alliesbar until <strong>${endDateStr}</strong></li>
          <li>Your data will be preserved for 30 days after that date</li>
          <li>You can reactivate your subscription at any time</li>
        </ul>
      </div>

      <div class="features">
        <p style="margin:0 0 12px; font-weight:600; color:var(--navy-dark);">
          Changed your mind? You can reactivate your subscription:
        </p>
        <div class="feature">
          <span class="feature-icon">✓</span>
          <span style="color:var(--muted); font-size:14px;">
            Keep all your data and settings
          </span>
        </div>
        <div class="feature">
          <span class="feature-icon">✓</span>
          <span style="color:var(--muted); font-size:14px;">
            No interruption in service
          </span>
        </div>
        <div class="feature">
          <span class="feature-icon">✓</span>
          <span style="color:var(--muted); font-size:14px;">
            Choose a new plan if you want
          </span>
        </div>
      </div>

      ${reactivationUrl ? `
      <div style="text-align:center; margin:24px 0;">
        <a href="${reactivationUrl}" class="button">
          Reactivate Subscription
        </a>
      </div>
      ` : ''}

      <p style="margin-top:24px; font-size:14px; color:var(--muted);">
        If you have any questions or need assistance, please don't hesitate to contact our support team.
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
