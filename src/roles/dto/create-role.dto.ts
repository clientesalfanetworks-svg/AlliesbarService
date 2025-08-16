import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

class PermissionDto {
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

enum RoleScope {
  GLOBAL = 'GLOBAL',
  STATION = 'STATION',
  REGIONAL = 'REGIONAL',
}

export class CreateRoleDto {
  @IsArray()
  @ApiProperty({
    example: [
      {
        id: 1,
      },
      { id: 2 },
    ],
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
  @IsNotEmpty()
  @ApiProperty({
    example: 'Manage data of station',
    description: 'goal of role',
    type: String,
  })
  decription: string;
}
