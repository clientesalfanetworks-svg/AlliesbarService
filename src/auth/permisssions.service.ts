import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ModuleRef, Reflector } from '@nestjs/core';
import { DiscoveryService, MetadataScanner } from '@nestjs/core';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';

import { PrismaService } from '../prisma/prisma.service';
import {
  Policy,
  REQUIRE_POLICIES_KEY,
} from 'src/common/decorator/require-permissions/require-permissions.decorator';

interface PermissionsDiff {
  toCreate: Policy[];
  toUpdate: Policy[];
  toDelete: Policy[];
  unchanged: Policy[];
}

interface PermissionComparison {
  id: number;
  resource: string;
  action: string;
  isActive: boolean;
}

@Injectable()
export class PermissionsService implements OnModuleInit {
  // export class PermissionsService  {


  private readonly logger = new Logger(PermissionsService.name);

  constructor(
    private tenantPrisma: TenantPrismaService,
    private reflector: Reflector,
    private discoveryService: DiscoveryService,
    private prisma: PrismaService,
  ) { }

  onModuleInit() {
    this.validatePermissionsConsistency();
  }

  async validatePermissionsConsistency() {
    try {
      const decoratorPermissions = await this.scanControllersForPermissions();

      const clientPermissions = decoratorPermissions.filter((p) => !p.isSuper);
      // const superPermissions = decoratorPermissions.filter((p) => p.isSuper);
      // Sincronizar permisos super
      // await this.syncSuperPermissions(superPermissions);

      // Sincronizar permisos de clientes
      await this.syncClientPermissions(clientPermissions);
      // await this.ensureDefaultRoles(); //-> BORRAR!!! ESTO ES SOLO PARA CUANDO NO HAY ROLES SE CREA UNO POR DEFECTO CON TODOS LOS PERMISOS
    } catch (error) {
      this.logger.error('Error during permissions validation:', error);
      throw error;
    }
  }

  async createPermissionsToDbClient(clientId: number) {
    const decoratorPermissions = await this.scanControllersForPermissions();

    const clientPermissions = decoratorPermissions.filter((p) => !p.isSuper);

    // Sincronizar permisos de clientes
    await this.createClientPermissions(clientPermissions, clientId);
  }

  async createClientPermissions(codePermissions: Policy[], clientId: number) {
    try {


      try {
        const tenantDB = await this.tenantPrisma.getClientDbConnection(
          clientId
        );

        // Obtener permisos actuales del tenant
        const dbPermissions = await tenantDB.permission.findMany({
          select: { id: true, resource: true, action: true, isActive: true },
        });

        // Calcular diferencias
        const diff = this.calculatePermissionsDiff(
          codePermissions,
          dbPermissions as PermissionComparison[],
        );

        // Aplicar cambios
        await this.applyPermissionChanges(
          diff,
          tenantDB,
          `client-${clientId}`,
        );
      } catch (clientError) {
        this.logger.error(
          `Error synchronizing permissions for client ${clientId}:`,
          clientError,
        );
        // Continuar con otros clientes en caso de error
      }
    } catch (error) {
      this.logger.error('❌ Error synchronizing client permissions:', error);
      throw error;
    }
  }



  private async syncSuperPermissions(codePermissions: Policy[]) {
    try {
      // Obtener permisos actuales de la BD
      const dbPermissions = await this.prisma.permission.findMany({
        select: { id: true, resource: true, action: true, isActive: true },
      });

      // Calcular diferencias
      const diff = this.calculatePermissionsDiff(
        codePermissions,
        dbPermissions as PermissionComparison[],
      );

      // Aplicar cambios
      await this.applyPermissionChanges(diff, this.prisma, 'super');
    } catch (error) {
      this.logger.error('❌ Error synchronizing super permissions:', error);
      throw error;
    }
  }

  async syncClientPermissions(codePermissions: Policy[]) {
    try {
      const clients = await this.prisma.client.findMany({
        select: { id: true },
      });

      for (const client of clients) {
        try {
          const tenantDB = await this.tenantPrisma.getClientDbConnection(
            client.id,
          );

          // Obtener permisos actuales del tenant
          const dbPermissions = await tenantDB.permission.findMany({
            select: { id: true, resource: true, action: true, isActive: true },
          });

          // Calcular diferencias
          const diff = this.calculatePermissionsDiff(
            codePermissions,
            dbPermissions as PermissionComparison[],
          );

          // Aplicar cambios
          await this.applyPermissionChanges(
            diff,
            tenantDB,
            `client-${client.id}`,
          );
        } catch (clientError) {
          this.logger.error(
            `❌ Error synchronizing permissions for client ${client.id}:`,
            clientError,
          );
          // Continuar con otros clientes en caso de error
        }
      }
    } catch (error) {
      this.logger.error('❌ Error synchronizing client permissions:', error);
      throw error;
    }
  }

  private calculatePermissionsDiff(
    codePermissions: Policy[],
    dbPermissions: PermissionComparison[],
  ): PermissionsDiff {
    const toCreate: Policy[] = [];
    const toUpdate: Policy[] = [];
    const toDelete: Policy[] = [];
    const unchanged: Policy[] = [];

    // Identificar permisos para crear o actualizar
    for (const codePermission of codePermissions) {
      const dbPermission = dbPermissions.find(
        (db) =>
          db.resource === codePermission.resource &&
          db.action === codePermission.action,
      );

      if (!dbPermission) {
        // Permiso nuevo, crear
        toCreate.push(codePermission);
      } else if (!dbPermission.isActive) {
        // Permiso existe pero está inactivo, reactivar
        toUpdate.push(codePermission);
      } else {
        // Permiso existe y está activo
        unchanged.push(codePermission);
      }
    }

    // Identificar permisos para desactivar (existen en BD pero no en código)
    for (const dbPermission of dbPermissions) {
      const codePermission = codePermissions.find(
        (code) =>
          code.resource === dbPermission.resource &&
          code.action === dbPermission.action,
      );

      if (!codePermission && dbPermission.isActive) {
        // Permiso existe en BD pero no en código, desactivar
        toDelete.push({
          resource: dbPermission.resource,
          action: dbPermission.action,
          isSuper: false, // No importa para desactivar
        });
      }
    }

    return { toCreate, toUpdate, toDelete, unchanged };
  }

  private async applyPermissionChanges(
    diff: PermissionsDiff,
    dbConnection: any,
    context: string,
  ) {
    try {
      // Crear nuevos permisos
      for (const permission of diff.toCreate) {
        try {
          await dbConnection.permission.create({
            data: {
              resource: permission.resource,
              action: permission.action,
              description: `Permission of  ${permission.action}  ${permission.resource}`,
              isActive: true,
            },
          });
        } catch (error) {
          continue;
        }
      }

      // Reactivar permisos existentes
      for (const permission of diff.toUpdate) {
        await dbConnection.permission.updateMany({
          where: {
            resource: permission.resource,
            action: permission.action,
            isActive: false,
          },
          data: {
            isActive: true,
            updatedAt: new Date(),
          },
        });
      }

      // Desactivar permisos huérfanos (en lugar de eliminar para mantener integridad)
      for (const permission of diff.toDelete) {
        await this.deactivatePermissionSafely(
          dbConnection,
          permission,
          context,
        );
      }
    } catch (error) {
      this.logger.error(
        `❌ Error applying permission changes for ${context}:`,
        error,
      );
      throw error;
    }
  }

  private async deactivatePermissionSafely(
    dbConnection: any,
    permission: Policy,
    context: string,
  ) {
    try {
      // Verificar si el permiso está siendo usado por algún rol
      const rolesUsingPermission = await dbConnection.rolePermission.findMany({
        where: {
          permission: {
            resource: permission.resource,
            action: permission.action,
          },
        },
        include: {
          role: { select: { name: true } },
        },
      });

      if (rolesUsingPermission.length > 0) {
        const roleNames = rolesUsingPermission
          .map((rp) => rp.role.name)
          .join(', ');
      }

      // Desactivar el permiso en lugar de eliminarlo
      await dbConnection.permission.updateMany({
        where: {
          resource: permission.resource,
          action: permission.action,
        },
        data: {
          isActive: false,
          updatedAt: new Date(),
        },
      });
    } catch (error) {
      this.logger.error(
        `❌ Error deactivating permission ${permission.resource}:${permission.action} for ${context}:`,
        error,
      );
      throw error;
    }
  }

  private scanControllersForPermissions(): Policy[] {
    const permissions: Policy[] = [];

    try {
      const controllers = this.discoveryService.getControllers();

      for (const controllerWrapper of controllers) {
        const { instance, metatype } = controllerWrapper;

        if (!instance || !metatype) continue;

        const controllerName = metatype.name;
        const prototype = Object.getPrototypeOf(instance);

        const methodNames = Object.getOwnPropertyNames(prototype).filter(
          (name) => {
            if (name === 'constructor') return false;
            const descriptor = Object.getOwnPropertyDescriptor(prototype, name);
            return descriptor && typeof descriptor.value === 'function';
          },
        );

        for (const methodName of methodNames) {
          try {
            const methodRef = prototype[methodName];
            const policies: Policy[] =
              this.reflector.get(REQUIRE_POLICIES_KEY, methodRef) || [];

            if (policies.length > 0) {
              for (const policy of policies) {
                if (policy.resource && policy.action) {
                  const existingPermission = permissions.find(
                    (p) =>
                      p.resource === policy.resource &&
                      p.action === policy.action &&
                      (p?.isSuper || false) === (policy?.isSuper || false),
                  );

                  if (!existingPermission) {
                    permissions.push({
                      resource: policy.resource,
                      action: policy.action,
                      isSuper: policy.isSuper || false,
                    });
                  }
                }
              }
            }
          } catch (methodError) {
            this.logger.warn(
              `⚠️ Error scanning method ${controllerName}.${methodName}:`,
              methodError.message,
            );
          }
        }
      }

      // Log summary by type
      const clientPerms = permissions.filter((p) => !p.isSuper);
      const superPerms = permissions.filter((p) => p.isSuper);
    } catch (error) {
      this.logger.error('❌ Error scanning controllers:', error);
      throw error;
    }

    return permissions;
  }

  // Método adicional para limpieza manual de permisos huérfanos
  async cleanupOrphanedPermissions(dryRun: boolean = true) {
    try {
      // Limpiar permisos super
      await this.cleanupOrphanedPermissionsInDb(this.prisma, 'super', dryRun);

      // Limpiar permisos de clientes
      const clients = await this.prisma.client.findMany({
        select: { id: true },
      });

      for (const client of clients) {
        const tenantDB = await this.tenantPrisma.getClientDbConnection(
          client.id,
        );
        await this.cleanupOrphanedPermissionsInDb(
          tenantDB,
          `client-${client.id}`,
          dryRun,
        );
      }
    } catch (error) {
      throw error;
    }
  }

  private async cleanupOrphanedPermissionsInDb(
    dbConnection: any,
    context: string,
    dryRun: boolean,
  ) {
    const inactivePermissions = await dbConnection.permission.findMany({
      where: { isActive: false },
      include: {
        roles: true,
      },
    });

    const orphanedPermissions = inactivePermissions.filter(
      (permission) => permission.roles.length === 0,
    );

    if (orphanedPermissions.length > 0) {
      if (!dryRun) {
        for (const permission of orphanedPermissions) {
          await dbConnection.permission.delete({
            where: { id: permission.id },
          });
        }
      } else {
      }
    }
  }

  // 1. Función principal para asegurar roles por defecto
  private async ensureDefaultRoles() {
    try {
      // Para super usuarios
      await this.ensureSuperDefaultRole();

      // Para usuarios de clientes
      await this.ensureClientsDefaultRoles();
    } catch (error) {
      this.logger.error('❌ Error ensuring default roles:', error);
      throw error;
    }
  }

  // 2. Crear rol por defecto para super usuarios
  private async ensureSuperDefaultRole() {
    try {
      // Verificar si hay super usuarios sin roles (necesitarías agregar esta tabla a tu schema)
      // Como no veo la tabla SuperUserRole en tu schema, asumo que no existe aún

      // Obtener todos los permisos super activos
      const allSuperPermissions = await this.prisma.permission.findMany({
        where: { isActive: true },
      });

      if (allSuperPermissions.length === 0) return;

      // Verificar si ya existe el rol por defecto
      let defaultRole = await this.prisma.role.findFirst({
        where: { name: 'default_role' },
      });

      if (!defaultRole && allSuperPermissions.length > 0) {
        defaultRole = await this.prisma.role.create({
          data: {
            name: 'default_role',
            description: '',
            permissions: {
              create: allSuperPermissions.map((permission) => ({
                permissionId: permission.id,
                grantedAt: new Date(),
                grantedBy: 1,
              })),
            },
          },
        });
      }
    } catch (error) {
      this.logger.error('❌ Error ensuring super default role:', error);
    }
  }

  // 3. Crear roles por defecto para todos los clientes
  private async ensureClientsDefaultRoles() {
    try {
      const clients = await this.prisma.client.findMany({
        select: { id: true },
      });

      for (const client of clients) {
        await this.ensureClientDefaultRole(client.id);
      }
    } catch (error) {
      this.logger.error('❌ Error ensuring clients default roles:', error);
    }
  }


  // 4. Crear rol por defecto para un cliente específico
  private async ensureClientDefaultRole(clientId: number) {
    try {
      const tenantDB = await this.tenantPrisma.getClientDbConnection(clientId);

      // Verificar si hay usuarios sin roles
      const usersWithoutRoles = await tenantDB.user.findMany({
        where: {
          userRoles: {
            none: {},
          },
        },
      });

      if (usersWithoutRoles.length === 0) return;

      // Obtener todos los permisos activos del cliente
      const allPermissions = await tenantDB.permission.findMany({
        where: { isActive: true },
      });

      if (allPermissions.length === 0) return;

      // Verificar si ya existe el rol por defecto
      let defaultRole = await tenantDB.role.findFirst({
        where: { name: 'default_role' },
      });

      if (!defaultRole) {
        defaultRole = await tenantDB.role.create({
          data: {
            name: 'default_role',
            description: '',
            scope: 'GLOBAL',
            permissions: {
              create: allPermissions.map((permission) => ({
                permissionId: permission.id,
                grantedAt: new Date(),
                grantedBy: 1,
              })),
            },
          },
        });
      }

      // Asignar el rol por defecto a usuarios sin roles
      const userRoleAssignments = usersWithoutRoles.map((user) => ({
        userId: user.id,
        roleId: defaultRole.id,
        assignedAt: new Date(),
        assignedBy: 1,
        isActive: true,
      }));

      if (userRoleAssignments.length > 0) {
        await tenantDB.userRole.createMany({
          data: userRoleAssignments,
        });
      }
    } catch (error) {
      this.logger.error(
        `❌ Error ensuring default role for client ${clientId}:`,
        error,
      );
    }
  }
}
