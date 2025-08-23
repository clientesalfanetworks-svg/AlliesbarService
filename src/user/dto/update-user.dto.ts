import { IsEmail, IsString, IsOptional, IsEnum, IsNumber, Min } from 'class-validator';
import { Status } from './create-user.dto';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  lastName?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  post?: string;

  @IsOptional()
  @IsEnum(Status)
  status?: Status;

  @IsOptional()
  @IsString()
  employe_number?: string;

  @IsOptional()
  @IsString()
  whatsapp?: string;

  @IsOptional()
  @IsString()
  byometric_key?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  blood_type?: string;

  @IsOptional()
  @IsString()
  emergency_number?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  id_role?: number

  @IsOptional()
  @IsString()
  password?: string;


  webAuthnCredential?: {
    publicKey: string;
    counter: number;
    authenticatorType: string;
    deviceName?: string;
  };
}