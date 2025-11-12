import { MailerService } from "@nestjs-modules/mailer";
import { Injectable } from "@nestjs/common";

@Injectable()
export class LicenseService {
    constructor(private mailerService: MailerService) { }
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