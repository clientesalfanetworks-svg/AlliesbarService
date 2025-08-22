import { ApiProperty, PartialType } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, IsEnum, IsOptional, IsString, ValidateNested } from 'class-validator';
import { PermissionDto, RoleScope } from './create-role.dto';
import { Optional } from '@nestjs/common';

export class UpdateRoleDto {
    @IsArray()
    @ArrayMinSize(0)
    @ValidateNested({ each: true })
    @ApiProperty({
        example: [{ id: 1 }, { id: 2 }],
        description: 'ID of permissions',
        type: PermissionDto,
    })
    addPermissions: PermissionDto[];


    @IsArray()
    @ArrayMinSize(0)
    @ValidateNested({ each: true })
    @ApiProperty({
        example: [{ id: 1 }, { id: 2 }],
        description: 'ID of permissions',
        type: PermissionDto,
    })
    removePermissions: PermissionDto[];


    @IsEnum(RoleScope)
    @ApiProperty({
        example: `${Object.entries(RoleScope)
            .map(([_, v]) => v)
            .join('|')}`,
        description: 'scope of role to access to stations',
    })
    scope: RoleScope;

    @IsString()
    @IsOptional()
    @ApiProperty({
        example: 'administrator',
        description: 'Name of permission',
        type: String,
    })
    name: string;

    @IsOptional()
    @ApiProperty({
        example: 'Manage data of station',
        description: 'goal of role',
        type: String,
    })
    description: string;
}
