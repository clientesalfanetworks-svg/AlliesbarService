import { MailerService } from "@nestjs-modules/mailer";
import { Injectable } from "@nestjs/common";

@Injectable()
export class MailService {

  constructor(private mailerService: MailerService) { }

  async sendUserConfirmation(otp: number, to: string, name: string) {
    try {
      await this.mailerService.sendMail({
        to,
        subject: 'Your Alliesbar verification code',
        html: this.buildTemplate(otp, name),
      });
    } catch (error) {
      console.error('Error sending email:', error);
      throw error;
    }
  }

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

  async sendLicenseExpiredEmail(email: string, clientName: string, expiresAt?: Date) {
    try {
      await this.mailerService.sendMail({
        to: email,
        subject: `License expired — ${clientName}`,
        html: this.buildLicenseExpiredTemplate(clientName, expiresAt),
      });
    } catch (error) {
      console.error('Error sending license expired email:', error);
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

  private buildTemplate(otp: number, name: string): string {
    return `
                <!DOCTYPE html>
                <html lang="en">
                <head>
                <meta charset="UTF-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                <title>Alliesbar — OTP</title>
                <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600&display=swap" rel="stylesheet" />
                <style>
                    :root{
                    --gold: #eab308;
                    --gold-dark: #f59e0b;
                    --navy: #0f3460;
                    --navy-dark: #0b2545;
                    --light: #ffffff;
                    --text-dark: #0f1724;
                    --muted: #6c757d;
                    --card-bg: #ffffff;
                    }
                    body{
                    margin:0;
                    font-family:'Poppins', sans-serif;
                    background: linear-gradient(180deg,#f4f7ff 0%, #ffffff 100%);
                    color:var(--text-dark);
                    -webkit-font-smoothing:antialiased;
                    -moz-osx-font-smoothing:grayscale;
                    }
                    .container{
                    max-width:680px;
                    margin:30px auto;
                    padding:30px;
                    }
                    .brand{
                    display:flex;
                    align-items:center;
                    gap:12px;
                    margin-bottom:20px;
                    }
                    .logo{
                    width:56px;
                    height:56px;
                    border-radius:10px;
                    background:linear-gradient(135deg,var(--navy),var(--navy-dark));
                    display:flex;
                    align-items:center;
                    justify-content:center;
                    color:var(--light);
                    font-weight:700;
                    font-size:18px;
                    box-shadow:0 6px 18px rgba(15,52,96,0.12);
                    }
                    .brand-name{
                    font-size:20px;
                    font-weight:600;
                    color:var(--navy-dark);
                    }
                    .card{
                    background:var(--card-bg);
                    border-radius:20px;
                    padding:60px 36px;
                    text-align:center;
                    box-shadow:0 10px 30px rgba(11,37,69,0.06);
                    }
                    h1{
                    margin:0;
                    font-size:22px;
                    color:var(--navy-dark);
                    font-weight:600;
                    }
                    p.lead{
                    margin:14px 0 28px;
                    color:var(--muted);
                    font-weight:500;
                    line-height:1.45;
                    }
                    .otp{
                    display:inline-block;
                    background:linear-gradient(180deg, rgba(234,179,8,0.08), rgba(15,52,96,0.03));
                    color:var(--gold-dark);
                    font-size:44px;
                    font-weight:700;
                    letter-spacing:6px;
                    padding:18px 34px;
                    border-radius:12px;
                    margin-top:24px;
                    box-shadow:0 8px 24px rgba(15,52,96,0.06);
                    }
                    .stats{
                    margin-top:28px;
                    display:flex;
                    gap:12px;
                    justify-content:center;
                    flex-wrap:wrap;
                    }
                    .stat{
                    background: #fbfbfd;
                    border-radius:10px;
                    padding:10px 14px;
                    min-width:120px;
                    text-align:center;
                    color:var(--muted);
                    font-size:13px;
                    }
                    .cta{
                    margin-top:28px;
                    display:block;
                    text-decoration:none;
                    color:var(--light);
                    background:linear-gradient(90deg,var(--navy),var(--navy-dark));
                    padding:12px 22px;
                    border-radius:10px;
                    font-weight:600;
                    width:max-content;
                    margin-left:auto;
                    margin-right:auto;
                    }
                    .footer{
                    margin-top:26px;
                    color:var(--muted);
                    font-size:12px;
                    text-align:center;
                    }
                    @media (max-width:520px){
                    .otp{font-size:34px; padding:16px 22px; letter-spacing:4px;}
                    .card{padding:36px 20px;}
                    }
                </style>
                </head>
                <body>
                     <div class="container">
                        <div class="header">
                        <a>Prove Your Alliesbar Identity</a>
                        </div>
                        <br />
                        <strong>Dear ${name}</strong>
                        <p>
                        We have received a login request for your Alliesbar account. For
                        security purposes, please verify your identity by providing the
                        following One-Time Password (OTP).
                        <br />
                        <b>Your verification code is:</b>
                        </p>
                        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-top:18px;">
                        <tr>
                            <td align="center">
                            <table role="presentation" cellpadding="0" cellspacing="0" style="display:inline-table;">
                                <tr>
                                <td style="background:#fff7e6;border:1px solid rgba(234,179,8,0.15);padding:14px 28px;border-radius:8px;box-shadow:0 6px 18px rgba(11,37,69,0.04);">
                                    <span style="font-size:32px;letter-spacing:6px;color:#b66f00;font-weight:700;">${otp}</span>
                                </td>
                                </tr>
                            </table>
                            </td>
                        </tr>
                        </table>

                        <p style="font-size: 0.9em">
                        <strong>Verification code is valid for 3 minutes.</strong>
                        <br />
                        <br />
                     
                        <strong>Do not forward or give this code to anyone.</strong>
                        <br />
                        <br />
                        <strong>Thank you for using Alliesbar.</strong>
                        <br />
                        <br />
                        Best regards,
                        <br />
                        <strong>Alliesbar</strong>
                        </p>

                        <hr style="border: none; border-top: 0.5px solid #131111" />
                        <div class="footer">
                        <p>This email can't receive replies.</p>
                        <p>
                            For more information about Alliesbar and your account, contact with your administrator.
                        </p>
                        </div>
                    </div>
                    
                </body>
                </html>`;
  }

  private buildLicenseExpiredTemplate(clientName: string, expiresAt?: Date): string {
    const dateStr = expiresAt ? new Date(expiresAt).toLocaleString() : 'unknown';
    return `
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>License Expired</title>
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
        background:linear-gradient(135deg,var(--navy),var(--navy-dark));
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
      .info{
        background:var(--gold-light);
        border:1px solid rgba(234,179,8,0.12);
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
        padding:12px 28px;
        border-radius:8px;
        font-weight:600;
        margin-top:12px;
      }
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
        <h1 class="title">License expired</h1>
      </div>

      <div class="card">
        <p class="lead">
          Hello,
        </p>

        <p class="lead">
          The license for <strong>${clientName}</strong> has expired on <strong>${dateStr}</strong>.
        </p>

        <div class="info">
          <p style="margin:0 0 6px;">
            <strong>What this means:</strong>
          </p>
          <ul style="margin:8px 0 0 20px; color:var(--muted)">
            <li>Access to premium features may be restricted.</li>
            <li>Some integrations or scheduled tasks could stop working.</li>
            <li>Please review billing or contact support to renew the license.</li>
          </ul>
        </div>

        <p style="margin-top:18px;">
          If you would like to renew or need assistance, please contact your account manager or reply to this message.
        </p>

        <center style="margin-top:18px;">
          <a href="https://alliesbar.com" class="button">Manage License</a>
        </center>

        <div class="footer">
          <p>This is an automatic notification from Alliesbar.</p>
          <p>&copy; ${new Date().getFullYear()} Alliesbar</p>
        </div>
      </div>
    </div>
  </body>
  </html>
  `;
  }
}