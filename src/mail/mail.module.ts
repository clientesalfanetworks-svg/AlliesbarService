import { MailerModule } from '@nestjs-modules/mailer';
import { Module } from '@nestjs/common';
import { MailService } from './mail.service';

@Module({
    imports: [
        MailerModule.forRoot({
      transport: {
        host: process.env.EMAIL_HOST,
        port: parseInt(process.env.EMAIL_PORT ?? "") || 587,
        ignoreTLS: false,
         secure: false,           // use STARTTLS on port 587
        requireTLS: true,       // force STARTTLS handshake
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD, // debe ser app-password si usas 2FA
        },
        tls: {
          // opcional durante pruebas locales; quitar en prod si no es necesario
          rejectUnauthorized: false,
        },
      },
      defaults: {
        from: '"No Reply" from alliesbar ',
      },
      preview: true,
    }),
    ],
    controllers: [],
    providers: [MailService],
    exports: [MailService],
})
export class MailModule {}
