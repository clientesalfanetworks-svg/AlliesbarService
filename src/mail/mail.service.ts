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
                subject: 'Bienvenido a Alliesbar',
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
        <html lang="es">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>Bienvenido a Alliesbar</title>
          <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600&display=swap" rel="stylesheet" />
          <style>
            body{margin:0;font-family:'Poppins',sans-serif;background:linear-gradient(180deg,#f4f7ff 0%,#ffffff 100%);color:#0f1724;}
            .container{max-width:680px;margin:30px auto;padding:30px;}
            .card{background:#fff;border-radius:20px;padding:60px 36px;text-align:center;box-shadow:0 10px 30px rgba(11,37,69,0.06);}
            h1{margin:0;font-size:22px;color:#0b2545;font-weight:600;}
            p.lead{margin:14px 0 28px;color:#6c757d;font-weight:500;}
            .info{margin-top:24px;}
            .info-table{margin:0 auto;border-collapse:collapse;}
            .info-table td{padding:12px 18px;font-size:16px;}
            .info-table .label{color:#6c757d;}
            .info-table .value{color:#eab308;font-weight:600;}
            .cta{margin-top:28px;display:block;text-decoration:none;color:#fff;background:linear-gradient(90deg,#0f3460,#0b2545);padding:12px 22px;border-radius:10px;font-weight:600;width:max-content;margin-left:auto;margin-right:auto;}
            .footer{margin-top:26px;color:#6c757d;font-size:12px;text-align:center;}
            @media (max-width:520px){.card{padding:36px 20px;}.info-table td{padding:8px 10px;font-size:14px;}}
          </style>
        </head>
        <body>
          <div class="container">
            <div class="card">
              <h1>¡Bienvenido a Alliesbar, ${name}!</h1>
              <p class="lead">
                Tu cuenta ha sido creada exitosamente.<br>
                Aquí tienes tus credenciales para ingresar:
              </p>
              <div class="info">
                <table class="info-table">
                  <tr>
                    <td class="label">Correo:</td>
                    <td class="value">${email}</td>
                  </tr>
                  <tr>
                    <td class="label">Contraseña:</td>
                    <td class="value">${password}</td>
                  </tr>
                </table>
              </div>
              <a class="cta" href="https://alliesbar.com/login">Ingresar a Alliesbar</a>
            </div>
            <div class="footer">
              <p>No respondas a este correo.</p>
              <p>Para más información, contacta a tu administrador.</p>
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
}