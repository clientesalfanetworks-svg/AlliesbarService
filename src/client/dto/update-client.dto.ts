import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DbStatus, Status } from '@prisma/client';
import { IsOptional, IsEmail, IsString, IsDateString } from 'class-validator';

export class UpdateClientDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  country_code?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  whatsapp?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  logo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  username?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  password?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  validity_date?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  validity_time?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  method_payment?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  date_payment?: string;

  @ApiProperty({ example: `${Object.values(Status).join(' | ')}` })
  @IsOptional()
  statusClient?: Status;

  @ApiProperty({ example: `${Object.values(DbStatus).join(' | ')}` })
  @IsOptional()
  db_status?: DbStatus;
}