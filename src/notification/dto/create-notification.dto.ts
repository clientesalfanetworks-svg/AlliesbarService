import { ApiProperty } from '@nestjs/swagger';
import { StatusNotification } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateNotificationDto {
  @ApiProperty({
   example: 'Botella creada con éxito',})
  @IsNotEmpty()
  @IsString()
  message: string;
  
  @ApiProperty({example:`${Object.values(StatusNotification).join(', ')}`})
  @IsEnum(StatusNotification)
  status: StatusNotification
  
  @IsNumber()
  @IsOptional()
  id_super:number;
}