import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { ExceptionService } from 'src/common/service/exception.service';

@Injectable()
export class RolesService {
  constructor(
    private tenantPrisma: TenantPrismaService,
    private exceptionService: ExceptionService,
  ) { }
  async create(createRoleDto: CreateRoleDto, clientId: number): Promise<any> {
    try {
      const tenantDB = await this.tenantPrisma.getClientDbConnection(clientId);

      const alreadyExist = await tenantDB.role.findFirst({
        where: {
          name: createRoleDto.name,
        },
      });

      if (alreadyExist) {
        throw new ConflictException(
          `Role with name ${createRoleDto.name} already exist`,
        );
      }

      const permissionIds = createRoleDto.permissions.map((p) => p.id);
      const existingPermissions = await tenantDB.permission.findMany({
        where: {
          id: {
            in: permissionIds,
          },
          isActive: true,
        },
      });

      if (existingPermissions.length !== permissionIds.length) {
        const foundIds = existingPermissions.map((p) => p.id);
        const missingIds = permissionIds.filter((id) => !foundIds.includes(id));
        throw new NotFoundException(
          `Not found all permissions o some is deactivated ${missingIds.join(', ')}`,
        );
      }

      const existingRoleWithSamePermissions = await tenantDB.role.findFirst({
        where: {
          scope: createRoleDto.scope,
          permissions: {
            every: {
              permissionId: {
                in: permissionIds,
              },
            },
          },
          // Asegurarse de que el rol no tenga más ni menos permisos que los solicitados
          AND: {
            permissions: {
              none: {
                permissionId: {
                  notIn: permissionIds,
                },
              },
            },
          },
        },
        include: {
          permissions: {
            include: {
              permission: true,
            },
          },
        },
      });

      if (existingRoleWithSamePermissions) {
        throw new ConflictException(
          `Already exist a role with same scope and permissions: ${existingRoleWithSamePermissions.name} `,
        );
      }

      const newRole = await tenantDB.role.create({
        data: {
          name: createRoleDto.name,
          description: createRoleDto.description,
          scope: createRoleDto.scope,
          permissions: {
            create: permissionIds.map((permissionId) => ({
              permission: {
                connect: {
                  id: permissionId,
                },
              },
              grantedAt: new Date(),
              grantedBy: 1, // TODO: Agregar el ID del usuario que está creando el rol
            })),
          },
        },
        include: {
          permissions: {
            include: {
              permission: true,
            },
          },
        },
      });

      return newRole;
    } catch (error) {
      console.error(`Error al crear role: ${error}`);
      this.exceptionService.handleException(error, 'create', 'role');
    }
  }

  async findAll(clientId: number): Promise<any[] | undefined> {
    try {
      const tenantDB = await this.tenantPrisma.getClientDbConnection(clientId);

      const roles = await tenantDB.role.findMany({
        select: {
          id: true,
          name: true,
          scope: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
          description: true,
          permissions: {
            select: {
              permission: {
                select: {
                  id: true,
                  action: true,
                  resource: true,
                  isActive: true,
                },
              },
            },
          },
        },
      });

      const formattedRoles = roles.map((role) => {
        const formattedPermissions = role.permissions.map((p) => {
          return p.permission;
        });
        return { ...role, permissions: formattedPermissions };
      });

      return formattedRoles;
    } catch (error) {
      console.error(`Error al listar roles`);
      this.exceptionService.handleException(error, 'findAll', 'role');
    }
  }

  async findAllPermissions(clientId: number): Promise<any[] | undefined> {
    try {
      const tenantDB = await this.tenantPrisma.getClientDbConnection(clientId);

      const permissions = await tenantDB.permission.findMany({
        where: {
          isActive: true,
        },
      });

      return permissions;
    } catch (error) {
      console.error(`Error al listar permisos`);
      this.exceptionService.handleException(error, 'findAllPermissions', 'permission');
    }
  }

  async findOne(id: number, clientId: number) {
    try {
      const tenantDB = await this.tenantPrisma.getClientDbConnection(clientId);

      const role = await tenantDB.role.findFirst({
        where: {
          id,
        },
        select: {
          id: true,
          name: true,
          permissions: {
            select: {
              permission: {
                select: {
                  id: true,
                  action: true,
                  resource: true,
                },
              },
            },
          },
        },
      });

      if (!role) {
        throw new NotFoundException(`Role not found with id: ${id}`);
      }

      const formattedPermissions = role.permissions.map((p) => {
        return p.permission;
      });
      return { ...role, permissions: formattedPermissions };
    } catch (error) {
      console.error(`Error al listar role`);
      this.exceptionService.handleException(error, 'findOne', 'role');
    }
  }

  async update(id: number, updateRoleDto: UpdateRoleDto, clientId: number, userId: number): Promise<any> {
    try {
      const tenantDB = await this.tenantPrisma.getClientDbConnection(clientId);

      const addPermissions = updateRoleDto.addPermissions ?? [];
      const removePermissions = updateRoleDto.removePermissions ?? [];

      // build permissions update object only with operations that exist
      const permissionsOps: any = {};
      if (addPermissions.length > 0) {
        permissionsOps.create = addPermissions.map((permission) => ({
          permission: { connect: { id: permission.id } },
          grantedAt: new Date(),
          grantedBy: userId,
        }));
      }
      if (removePermissions.length > 0) {
        permissionsOps.deleteMany = removePermissions.map((permission) => ({
          permissionId: permission.id,
        }));
      }

      const data: any = {
        // whitelist only real Role fields
        name: updateRoleDto.name,
        description: updateRoleDto.description,
        scope: updateRoleDto.scope,
      };

      // attach permissions operations only if any
      if (Object.keys(permissionsOps).length > 0) {
        data.permissions = permissionsOps;
      }

      const updatedRole = await tenantDB.role.update({
        where: { id },
        data,
        include: {
          permissions: {
            include: { permission: true },
          },
        },
      });

      return updatedRole;
    } catch (error) {
      console.error(`Error al actualizar role: ${error}`);
      this.exceptionService.handleException(error, 'update', 'role');
    }
  }

  remove(id: number) {
    return `This action removes a #${id} role`;
  }
}
