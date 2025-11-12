import { MailerService } from "@nestjs-modules/mailer";
import {  Injectable } from "@nestjs/common";

@Injectable()
export class FailedPaymentService {
    constructor(private mailerService: MailerService) { }
    
    async sendPaymentFailedEmail(email: string, clientName: string, attemptDate?: Date, retryDate?: Date) {
        try {
            await this.mailerService.sendMail({
                to: email,
                subject: `Payment Failed — Action Required for ${clientName}`,
                html: this.buildPaymentFailedTemplate(clientName, attemptDate, retryDate),
            });
        } catch (error) {
            console.error('Error sending payment failed email:', error);
            throw error;
        }
    }

    private buildPaymentFailedTemplate(clientName: string, attemptDate?: Date, retryDate?: Date): string {
        const attemptDateStr = attemptDate ? new Date(attemptDate).toLocaleString() : 'recently';
        const retryDateStr = retryDate ? new Date(retryDate).toLocaleDateString() : 'soon';
        
        return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Payment Failed</title>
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
      --danger:#dc2626;
      --danger-light:#fee2e2;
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
      background:linear-gradient(135deg,var(--danger),#b91c1c);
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
    .alert{
      background:var(--danger-light);
      border-left:4px solid var(--danger);
      padding:16px 20px;
      border-radius:8px;
      margin:18px 0;
    }
    .alert-title{
      color:var(--danger);
      font-weight:600;
      font-size:16px;
      margin:0 0 8px;
    }
    .info{
      background:#f8fafc;
      border:1px solid #e2e8f0;
      padding:16px;
      border-radius:10px;
      margin:18px 0;
    }
    .info strong{ color:var(--navy-dark); }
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
    .steps{
      background:#f8fafc;
      padding:20px;
      border-radius:10px;
      margin:18px 0;
    }
    .step{
      display:flex;
      align-items:flex-start;
      margin-bottom:16px;
    }
    .step:last-child{ margin-bottom:0; }
    .step-number{
      background:var(--navy);
      color:white;
      width:28px;
      height:28px;
      border-radius:50%;
      display:flex;
      align-items:center;
      justify-content:center;
      font-weight:600;
      font-size:14px;
      flex-shrink:0;
      margin-right:12px;
    }
    .step-text{ flex:1; padding-top:4px; }
    .footer{ margin-top:22px; color:var(--muted); font-size:13px; text-align:center; }
    @media (max-width:600px){
      .container{ padding:0 16px; margin:20px auto; }
      .card{ padding:20px; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <img src="https://dev.alliesbar.com/copa.ico" alt="Alliesbar" class="logo" />
      <h1 class="title">Payment Failed</h1>
    </div>

    <div class="card">
      <p class="lead">
        Hello,
      </p>

      <div class="alert">
        <div class="alert-title">⚠️ Payment Issue Detected</div>
        <p style="margin:0; color:var(--muted);">
          We were unable to process the payment for <strong>${clientName}</strong> on <strong>${attemptDateStr}</strong>.
        </p>
      </div>

      <p class="lead">
        Your subscription has been temporarily suspended, and access to the application has been restricted until the payment issue is resolved.
      </p>

      <div class="info">
        <p style="margin:0 0 6px;">
          <strong>🔒 What's affected:</strong>
        </p>
        <ul style="margin:8px 0 0 20px; color:var(--muted)">
          <li>Access to your inventory management system is suspended</li>
          <li>All premium features are temporarily unavailable</li>
          <li>Scheduled tasks and integrations have been paused</li>
          <li>Your data remains safe and will be restored upon payment</li>
        </ul>
      </div>

      <div class="steps">
        <p style="margin:0 0 16px; font-weight:600; color:var(--navy-dark);">
          How to resolve this:
        </p>
        
        <div class="step">
          <div class="step-number">1</div>
          <div class="step-text">
            <strong>Update your payment method</strong><br>
            <span style="color:var(--muted);">Make sure your card has sufficient funds and hasn't expired</span>
          </div>
        </div>

        <div class="step">
          <div class="step-number">2</div>
          <div class="step-text">
            <strong>Verify billing information</strong><br>
            <span style="color:var(--muted);">Check that your billing address and card details are correct</span>
          </div>
        </div>

        <div class="step">
          <div class="step-number">3</div>
          <div class="step-text">
            <strong>Retry payment</strong><br>
            <span style="color:var(--muted);">Click the button below to update your payment and restore access</span>
          </div>
        </div>
      </div>

      <p style="margin-top:18px; color:var(--muted); font-size:14px;">
        💡 <strong>Note:</strong> We will automatically retry the payment on <strong>${retryDateStr}</strong>. 
        To avoid service interruption, please update your payment method as soon as possible.
      </p>

      <center style="margin-top:24px;">
        <a href="https://alliesbar.com/billing" class="button">Update Payment Method</a>
      </center>

      <p style="margin-top:24px; font-size:14px; color:var(--muted);">
        If you believe this is a mistake or need assistance, please contact our support team at 
        <a href="mailto:support@alliesbar.com" style="color:var(--navy);">support@alliesbar.com</a>
      </p>

      <div class="footer">
        <p>This is an automatic notification from Alliesbar.</p>
        <p>&copy; ${new Date().getFullYear()} Alliesbar — Inventory Management System</p>
      </div>
    </div>
  </div>
</body>
</html>
`;
    }
}