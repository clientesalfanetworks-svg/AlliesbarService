import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TenantPrismaService } from '../prisma/tenant-prisma.service';
import { UsersService } from '../user/user.service';
import { spawn } from 'child_process';
import { writeFile, unlink } from 'fs/promises';
import { join } from 'path';
import { Status } from 'src/user/dto/create-user.dto';
import { PermissionsService } from '../auth/permisssions.service';
import { MailService } from 'src/mail/mail.service';

@Injectable()
export class DatabaseService {
  private readonly logger = new Logger(DatabaseService.name);

  constructor(
    private prisma: PrismaService,
    private tenantPrisma: TenantPrismaService,
    private usersService: UsersService,
    private permissionsService: PermissionsService,
    private mailService: MailService,
  ) { }
  private runPrismaPush(databaseUrl: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const proc = spawn(
        'npx',
        ['prisma', 'db', 'push', '--schema=./prisma/client/schema.client.prisma'],
        {
          shell: true,
          stdio: 'inherit',
          env: {
            ...process.env,
            DATABASE_CLIENT_URL: databaseUrl,
          },
        },
      );

      proc.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`Prisma db push failed with code ${code}`));
      });

      proc.on('error', reject);
    });
  }

  async createClientDatabase(clientId: number, password: string): Promise<string> {
    try {
      const client = await this.prisma.client.findUnique({
        where: { id: clientId },
      });

      if (!client) {
        throw new Error(`Cliente con ID ${clientId} no encontrado`);
      }

      const dbName = `allies_client_${clientId}`;
      const dbUser = `allies_user_${clientId}`;
      const dbPassword = this.generateDatabasePassword(16);

      this.logger.log(`Creando base de datos ${dbName} para cliente ${client.name}`);

      const sql = `
CREATE DATABASE IF NOT EXISTS \`${dbName}\`;
DROP USER IF EXISTS '${dbUser}'@'localhost';
CREATE USER '${dbUser}'@'localhost' IDENTIFIED BY '${dbPassword}';
GRANT ALL PRIVILEGES ON \`${dbName}\`.* TO '${dbUser}'@'localhost';
FLUSH PRIVILEGES;
`;

      // (Se mantiene el archivo solo por compatibilidad / debug)
      const sqlFilePath = join(process.cwd(), `create_client_${clientId}.sql`);
      await writeFile(sqlFilePath, sql);

      // 🔥 EJECUCIÓN PORTABLE (Linux / Windows)
      await this.runMysqlCommand(sql);

      await unlink(sqlFilePath);

      const encodedPassword = encodeURIComponent(dbPassword);
      const connectionUrl = `mysql://${dbUser}:${encodedPassword}@localhost:3306/${dbName}`;

      const tempEnvPath = join(process.cwd(), '.env.tenant.tmp');
      await writeFile(tempEnvPath, `DATABASE_CLIENT_URL="${connectionUrl}"`);

      try {
        this.logger.log(`Aplicando migraciones a la base de datos ${dbName}`);
        await this.runPrismaPush(connectionUrl);


        await this.prisma.client.update({
          where: { id: clientId },
          data: {
            url_db: connectionUrl,
            db_name: dbName,
            db_user: dbUser,
            db_status: 'ACTIVE',
          },
        });

        const tenantDb = await this.tenantPrisma.getTenantConnection(connectionUrl, clientId);

        await this.permissionsService.createPermissionsToDbClient(clientId);

        const allPermissions = await tenantDb.permission.findMany({
          where: { isActive: true },
        });

        const adminRole = await tenantDb.role.create({
          data: {
            name: 'administrator',
            description: 'Full administrator access with all permissions',
            scope: 'GLOBAL',
            permissions: {
              create: allPermissions.map((p) => ({
                permissionId: p.id,
                grantedAt: new Date(),
                grantedBy: 1,
              })),
            },
          },
        });


        const user = await this.usersService.create(
          {
            name: client.name,
            lastName: 'Admin',
            email: client.email,
            password,
            post: 'Administrador',
            status: Status.ACTIVE,
            employe_number: 'ADMIN-001',
            whatsapp: client.whatsapp || '',
            address: 'Dirección principal',
            blood_type: 'No especificado',
            emergency_number: 'No especificado',
            client_id: clientId,
            id_roles: [adminRole.id],
          },
          clientId,
        );

        await tenantDb.suppliers.create({
          data: {
            name: 'Generic Supplier',
            person_contact: 'Contact Person',
            phone: '+1234567890',
            email: 'contact@genericsupplier.com',
            address: '123 Supplier St',
            city: 'City',
            country: 'Country',
            rfc_nif: 'N/A',
            id_user: user.id,
          },
        });

        await tenantDb.typeStation.create({
          data: {
            type: 'Main Storage',
            id_user: user.id,
          }
        })

        await tenantDb.configuration.create({
          data: {
            beverage_tax: '18%',
            stock: 100,
            name_label: 'Standard label',
            message_sale: 'Thank you for your purchase',
            id_user: user.id,
          },
        });

        // Crear roles adicionales del sistema
        await this.createSystemRoles(tenantDb);

        await this.mailService.sendWelcomeEmail(client.email, client.name, password);
        return connectionUrl;
      } finally {
        await unlink(tempEnvPath).catch(() => { });
      }
    } catch (error) {
      this.logger.error(`Error al crear la base de datos del cliente: ${error.message}`);
      await this.prisma.client.update({
        where: { id: clientId },
        data: { db_status: 'SUSPENDED' },
      });
      throw error;
    }
  }

  // 🔥 MYSQL PORTABLE
  private runMysqlCommand(sql: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const mysql = spawn(
        'mysql',
        [
          `-u${process.env.DB_ROOT_USER}`,
          `-p${process.env.DB_ROOT_PASSWORD}`,
          '-h',
          'localhost',
        ],
        { shell: true },
      );

      mysql.stdin.write(sql);
      mysql.stdin.end();

      mysql.on('close', (code) => {
        code === 0 ? resolve() : reject(new Error(`mysql exited with code ${code}`));
      });

      mysql.on('error', reject);
    });
  }

  private runShellCommand(command: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const proc = spawn(command, { shell: true, stdio: 'inherit' });
      proc.on('close', (code) =>
        code === 0 ? resolve() : reject(new Error(`Command failed: ${command}`)),
      );
      proc.on('error', reject);
    });
  }

  private generateDatabasePassword(length: number): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._';
    let pwd = '';
    for (let i = 0; i < length; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return pwd;
  }

  private async createSystemRoles(tenantDb: any): Promise<void> {
    this.logger.log('Creando roles del sistema...');

    const rolesToCreate = [
      {
        name: 'point_sale',
        description: 'Role for point of sale users',
        scope: 'STATION',
        resource: 'point-sale',
        actions: ['create', 'read', 'update', 'delete'],
      },
      {
        name: 'inventory_manager',
        description: 'Inventory management role',
        scope: 'STATION',
        resource: 'inventory',
        actions: ['create', 'read', 'delete', 'courtesy', 'broken', 'checkout'],
      },
      {
        name: 'bottle_manager',
        description: 'Role for bottle management',
        scope: 'GLOBAL',
        resource: 'bottle',
        actions: ['create', 'read', 'update', 'delete', 'synchronize'],
      },
      {
        name: 'user_manager',
        description: 'User management role',
        scope: 'GLOBAL',
        resource: 'user',
        actions: ['create', 'read', 'update', 'delete'],
      },
      {
        name: 'outlets_manager',
        description: 'Outlets management role',
        scope: 'REGIONAL',
        resource: 'station',
        actions: ['create', 'read', 'update', 'delete'],
      },
      {
        name: 'event_manager',
        description: 'Event management role',
        scope: 'REGIONAL',
        resource: 'event',
        actions: ['create', 'read', 'update', 'delete'],
      },
      {
        name: 'customer_manager',
        description: 'Customer management role',
        scope: 'GLOBAL',
        resource: 'customer',
        actions: ['create'],
      },
      {
        name: 'drink_manager',
        description: 'drinks management role',
        scope: 'GLOBAL',
        resource: 'drink',
        actions: ['create', 'read', 'update', 'delete'],
      },
      {
        name: 'config_manager',
        description: 'Configuration management role',
        scope: 'GLOBAL',
        resource: 'configuration',
        actions: ['create', 'read', 'update', 'delete'],
      },
      {
        name: 'supplier_manager',
        description: 'Supplier management role',
        scope: 'GLOBAL',
        resource: 'supplier',
        actions: ['create', 'read', 'update', 'delete'],
      },
      {
        name: 'cocktail_manager',
        description: 'Cocktail management role',
        scope: 'GLOBAL',
        resource: 'cocktail-menu',
        actions: ['create', 'read', 'update'],
      },
      {
        name: 'supplies_manager',
        description: 'Supplies management role',
        scope: 'STATION',
        resource: 'supplies',
        actions: ['create', 'read', 'update', 'delete'],
      },
    ];

    for (const roleData of rolesToCreate) {
      try {
        // Verificar si el rol ya existe
        const existingRole = await tenantDb.role.findFirst({
          where: { name: roleData.name },
        });

        if (existingRole) {
          this.logger.log(`Rol ${roleData.name} ya existe, omitiendo...`);
          continue;
        }

        // Buscar permisos según el recurso y acciones
        const permissions = await tenantDb.permission.findMany({
          where: {
            resource: roleData.resource,
            action: { in: roleData.actions },
            isActive: true,
          },
        });

        if (permissions.length === 0) {
          this.logger.warn(
            `No se encontraron permisos para ${roleData.resource}. El rol ${roleData.name} se creará sin permisos.`,
          );
        }

        // Crear el rol con sus permisos
        await tenantDb.role.create({
          data: {
            name: roleData.name,
            description: roleData.description,
            scope: roleData.scope,
            permissions: {
              create: permissions.map((p) => ({
                permissionId: p.id,
                grantedAt: new Date(),
                grantedBy: 1,
              })),
            },
          },
        });

        this.logger.log(
          `✅ Rol ${roleData.name} creado exitosamente con ${permissions.length} permisos`,
        );
      } catch (error) {
        this.logger.error(`Error al crear rol ${roleData.name}: ${error.message}`);
      }
    }

    this.logger.log('Roles del sistema creados exitosamente');
  }
}
