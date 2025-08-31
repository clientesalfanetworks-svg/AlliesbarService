import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './strategies/jwt.strategy';
import { PrismaModule } from '../prisma/prisma.module';
import { SuperUserModule } from 'src/super-user/super-user.module';
import { TokenService } from './token/token.service';
import { WebAuthnService } from 'src/web-authn-credential/service/webathn.service';
import { PermissionsService } from './permisssions.service';
import { DiscoveryService, MetadataScanner } from '@nestjs/core';
import { MailModule } from 'src/mail/mail.module';
import { MailService } from 'src/mail/mail.service';

@Module({
  imports: [
    PrismaModule,
    PassportModule,
    SuperUserModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'alliesbar-secret-key',
      signOptions: { expiresIn: '8h' },
    }),
    MailModule
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    TokenService,
    WebAuthnService,
    PermissionsService,
    MetadataScanner,
    DiscoveryService,
    MailService
  ],
  exports: [AuthService, JwtModule, PermissionsService],
})
export class AuthModule {}
