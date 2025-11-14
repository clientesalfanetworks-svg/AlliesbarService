import { IsEmail, IsString, IsOptional, IsEnum, IsNumber, Min, IsArray } from 'class-validator';
import { Status } from './create-user.dto';
import { Transform } from 'class-transformer';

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
  @IsArray()
  @IsNumber({}, { each: true })
  @Transform(({ value }) => Array.isArray(value) ? value : [value])
  id_roles?: number[];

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