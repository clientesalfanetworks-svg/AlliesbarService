import { Module } from '@nestjs/common';
import { WebAuthnCredentialService } from './web-authn-credential.service';
import { WebAuthnCredentialController } from './web-authn-credential.controller';
import { WebAuthnService } from './service/webathn.service';

@Module({
  controllers: [WebAuthnCredentialController],
  providers: [WebAuthnCredentialService],
  exports: [WebAuthnCredentialService],
})
export class WebAuthnCredentialModule {}
