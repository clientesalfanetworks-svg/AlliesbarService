import { Module } from '@nestjs/common';
import { UsersService } from './user.service'; 
import { UsersController } from './user.controller'; 
import { PrismaModule } from '../prisma/prisma.module';
import { WebAuthnCredentialModule } from 'src/web-authn-credential/web-authn-credential.module';

@Module({
  imports: [PrismaModule, WebAuthnCredentialModule],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}