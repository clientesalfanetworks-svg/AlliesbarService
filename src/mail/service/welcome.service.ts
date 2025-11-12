import { MailerService } from "@nestjs-modules/mailer";
import { Injectable } from "@nestjs/common";

@Injectable()
export class WelcomeService {
    constructor(private readonly mailerService: MailerService) { }
    async sendWelcomeEmail(email: string, name: string, password: string) {
        try {
            await this.mailerService.sendMail({
                to: email,
                subject: 'Welcome to Alliesbar',
                html: this.buildWelcomeTemplate(name, email, password),
            });
        } catch (error) {
            console.error('Error sending welcome email:', error);
            throw error;
        }
    }
    private buildWelcomeTemplate(name: string, email: string, password: string): string {
        return `
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Welcome to Alliesbar</title>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
    <style>
      :root {
        --gold: #eab308;
        --gold-light: #fef9e7;
        --navy: #0f3460;
        --navy-dark: #0b2545;
        --light: #ffffff;
        --text-dark: #0f1724;
        --muted: #6c757d;
      }
      body {
        margin: 0;
        font-family: 'Poppins', sans-serif;
        background: #f4f7ff;
        color: var(--text-dark);
        -webkit-font-smoothing: antialiased;
      }
      .container {
        max-width: 650px;
        margin: 40px auto;
        padding: 0;
      }
      .header {
        background: linear-gradient(135deg, var(--navy), var(--navy-dark));
        padding: 30px;
        text-align: center;
        border-radius: 16px 16px 0 0;
      }
      .logo {
        margin: 0 auto 15px;
        width: 80px;
        height: 80px;
      }
      .welcome-text {
        color: white;
        font-size: 28px;
        font-weight: 600;
        margin: 0;
      }
      .card {
        background: white;
        border-radius: 0 0 16px 16px;
        padding: 40px;
        box-shadow: 0 10px 30px rgba(11,37,69,0.08);
      }
      .lead {
        font-size: 17px;
        line-height: 1.6;
        color: #4b5563;
        margin-bottom: 30px;
      }
      .credentials-box {
        background: var(--gold-light);
        border: 1px solid rgba(234,179,8,0.2);
        border-radius: 12px;
        padding: 25px;
        margin: 30px 0;
      }
      .credential-item {
        padding: 12px 0;
        display: flex;
        align-items: center;
        border-bottom: 1px solid rgba(234,179,8,0.15);
      }
      .credential-item:last-child {
        border-bottom: none;
      }
      .label {
        flex: 0 0 100px;
        color: var(--muted);
        font-size: 14px;
      }
      .value {
        flex: 1;
        font-weight: 600;
        color: var(--navy-dark);
        font-size: 16px;
      }
      .button {
        display: inline-block;
        background: linear-gradient(90deg, var(--gold), #f59e0b);
        color: white;
        text-decoration: none;
        padding: 14px 40px;
        border-radius: 8px;
        font-weight: 600;
        margin-top: 10px;
        transition: transform 0.2s;
      }
      .button:hover {
        transform: translateY(-2px);
      }
      .footer {
        text-align: center;
        padding-top: 30px;
        color: var(--muted);
        font-size: 13px;
        line-height: 1.5;
      }
      .highlight {
        color: var(--navy);
        font-weight: 500;
      }
      @media (max-width: 600px) {
        .container { padding: 0 15px; margin: 20px auto; }
        .header { padding: 25px 20px; }
        .card { padding: 30px 20px; }
        .credentials-box { padding: 20px 15px; }
        .lead { font-size: 16px; }
      }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="header">
        <img src="https://dev.alliesbar.com/copa.ico" alt="Alliesbar Logo" class="logo" onerror="this.style.display='none'">
        <h1 class="welcome-text">Welcome to Alliesbar!</h1>
      </div>
      
      <div class="card">
        <p class="lead">
          Hello <span class="highlight">${name}</span>,<br>
          Your Alliesbar account has been successfully created. We're excited to have you join us!
        </p>
        
        <p>Please use the following credentials to log in to your account:</p>
        
        <div class="credentials-box">
          <div class="credential-item">
            <div class="label">Email:</div>
            <div class="value">${email}</div>
          </div>
          <div class="credential-item">
            <div class="label">Password:</div>
            <div class="value">${password}</div>
          </div>
        </div>
        
        <p>For security reasons, we recommend changing your password after your first login.</p>
        
        <center>
          <a href="https://alliesbar.com" class="button">Sign In to Alliesbar</a>
        </center>
        
        <div class="footer">
          <p>This is an automated email. Please do not reply.</p>
          <p>If you need assistance, please contact your administrator.</p>
          <p>&copy; ${new Date().getFullYear()} Alliesbar. All rights reserved.</p>
        </div>
      </div>
    </div>
  </body>
  </html>
  `;
    }
}
