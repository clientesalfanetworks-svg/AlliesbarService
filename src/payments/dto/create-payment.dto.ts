import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsString, IsEmail, IsOptional, ValidateNested, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';

export class NewClientDataDto {
  @ApiProperty({ example: 'My Company' })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty({ example: 'email@email.com' })
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @ApiProperty({ example: '1234567890' })
  @IsNotEmpty()
  @IsString()
  country_code: string;

  @ApiProperty({ example: '1234567890' })
  @IsNotEmpty()
  @IsString()
  whatsapp: string;

  @ApiProperty({ example: '123 Main St' })
  @IsNotEmpty()
  @IsString()
  address: string;

  @ApiProperty({ example: 'New York' })
  @IsNotEmpty()
  @IsString()
  city: string;
}
export enum PlanType {
  MONTHLY = 'monthly',
  YEARLY = 'yearly',
}

export class CreatePaymentDto {


  @ApiProperty({
    description: 'ID del cliente existente (opcional si es cliente nuevo)',
    example: 1,
    required: false
  })
  @IsOptional()
  @IsNumber()
  client_id?: number;

  @ApiProperty({
    description: 'Datos del nuevo cliente (requerido si no hay client_id)',
    type: NewClientDataDto,
    required: false
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => NewClientDataDto)
  new_client?: NewClientDataDto;

  @ApiProperty({
    description: 'Tipo de plan de suscripción',
    enum: PlanType,
    default: PlanType.MONTHLY
  })
  @IsEnum(PlanType)
  plan_type: 'monthly' | 'yearly';
}

