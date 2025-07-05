import { PartialType } from '@nestjs/swagger';
import { CreateWebAuthnCredentialDto } from './create-web-authn-credential.dto';

export class UpdateWebAuthnCredentialDto extends PartialType(CreateWebAuthnCredentialDto) {}
