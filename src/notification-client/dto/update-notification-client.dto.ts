import { PartialType } from '@nestjs/swagger';
import { CreateNotificationClientDto } from './create-notification-client.dto';

export class UpdateNotificationClientDto extends PartialType(CreateNotificationClientDto) {}
