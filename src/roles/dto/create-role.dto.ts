import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
  Min,
  minLength,
  MinLength,
  ValidateNested,
  ArrayMinSize
} from 'class-validator';

export class PermissionDto {
  @IsPositive()
  @IsNotEmpty()
  @IsNumber()
  @ApiProperty({
    example: 1,
    description: 'ID of permission',
    type: Number,
  })
  id: number;
}

export enum RoleScope {
  GLOBAL = 'GLOBAL',
  STATION = 'STATION',
  REGIONAL = 'REGIONAL',
}

export class CreateRoleDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @ApiProperty({
    example: [{ id: 1 }, { id: 2 }],
    description: 'ID of permissions',
    type: PermissionDto,
  })
  permissions: PermissionDto[];

  @IsEnum(RoleScope)
  @ApiProperty({
    example: `${Object.entries(RoleScope)
      .map(([_, v]) => v)
      .join('|')}`,
    description: 'scope of role to access to stations',
  })
  scope: RoleScope;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({
    example: 'administrator',
    description: 'Name of permission',
    type: String,
  })
  name: string;

  @IsString()
  @ApiProperty({
    example: 'Manage data of station',
    description: 'goal of role',
    type: String,
  })
  description: string;
}
