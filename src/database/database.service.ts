import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TenantPrismaService } from '../prisma/tenant-prisma.service';
import { UsersService } from '../user/user.service';
import { exec } from 'child_process';
import { promisify } from 'util';
import { writeFile, unlink } from 'fs/promises';
import { join } from 'path';
import { Status } from 'src/user/dto/create-user.dto';
import { PermissionsService } from '../auth/permisssions.service';
import { MailService } from 'src/mail/mail.service';
import { permission } from 'process';
const execAsync = promisify(exec);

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

  /**
   * Crea una nueva base de datos para un cliente recién registrado
   */
  async createClientDatabase(clientId: number, password: string): Promise<string> {
    try {
      // 1. Obtener la información del cliente
      const client = await this.prisma.client.findUnique({
        where: { id: clientId },
      });

      if (!client) {
        throw new Error(`Cliente con ID ${clientId} no encontrado`);
      }

      // 2. Generar nombres para la base de datos
      const dbName = `allies_client_${clientId}`;
      const dbUser = `allies_user_${clientId}`;
      // Generar contraseña compatible con URLs
      const dbPassword = this.generateDatabasePassword(16);

      this.logger.log(`Creando base de datos ${dbName} para cliente ${client.name}`);

      // 3. Crear la base de datos y usuario usando MySQL
      const sql = `
CREATE DATABASE IF NOT EXISTS \`${dbName}\`;
DROP USER IF EXISTS '${dbUser}'@'localhost';
CREATE USER '${dbUser}'@'localhost' IDENTIFIED BY '${dbPassword}';
GRANT ALL PRIVILEGES ON \`${dbName}\`.* TO '${dbUser}'@'localhost';
FLUSH PRIVILEGES;
`;
      const sqlFilePath = join(process.cwd(), `create_client_${clientId}.sql`);
      await writeFile(sqlFilePath, sql);

      const createDbCommand = `mysql -u${process.env.DB_ROOT_USER} -p${process.env.DB_ROOT_PASSWORD} -h localhost < ${sqlFilePath}`;
      await execAsync(createDbCommand);
      await unlink(sqlFilePath);

      // 4. Construir la URL de conexión con codificación adecuada
      const encodedPassword = encodeURIComponent(dbPassword);
      const connectionUrl = `mysql://${dbUser}:${encodedPassword}@localhost:3306/${dbName}`;

      // 5. Guardar archivo .env temporal para migración
      const tempEnvPath = join(process.cwd(), '.env.tenant.tmp');
      await writeFile(tempEnvPath, `DATABASE_CLIENT_URL="${connectionUrl}"`);

      try {
        // 6. Ejecutar migración con el esquema del cliente con manejo de errores mejorado
        this.logger.log(`Aplicando migraciones a la base de datos ${dbName}`);

        try {
          await execAsync(
            `DATABASE_CLIENT_URL="${connectionUrl}" npx prisma db push --schema=./prisma/client/schema.client.prisma`,
          );
        } catch (migrationError) {
          this.logger.error(`Error al aplicar migraciones: ${migrationError.message}`);
          // Intentar nuevamente con contraseña explícitamente escapada
          const quotedConnectionUrl = `mysql://${dbUser}:"${dbPassword.replace(/"/g, '\\"')}"@localhost:3306/${dbName}`;
          await execAsync(
            `DATABASE_CLIENT_URL="${quotedConnectionUrl}" npx prisma db push --schema=./prisma/client/schema.client.prisma`,
          );
        }

        // 7. Actualizar la información del cliente con la URL de conexión
        await this.prisma.client.update({
          where: { id: clientId },
          data: {
            url_db: connectionUrl,
            db_name: dbName,
            db_user: dbUser,
            db_status: 'ACTIVE',
          },
        });

        // 8. Crear tipo de usuario ADMIN en la base de datos del cliente
        const tenantDb = await this.tenantPrisma.getTenantConnection(connectionUrl, clientId);


        // Trigger permission sync for this specific client
        await this.permissionsService.createPermissionsToDbClient(clientId);

        // 8.2. Now get all permissions that were just created
        const allPermissions = await tenantDb.permission.findMany({
          where: { isActive: true },
        });

        // 8.3. Create administrator role with all permissions
        const adminRole = await tenantDb.role.create({
          data: {
            name: 'administrator',
            description: 'Full administrator access with all permissions',
            scope: 'GLOBAL',
            permissions: {
              create: allPermissions.map((permission) => ({
                permissionId: permission.id,
                grantedAt: new Date(),
                grantedBy: 1, // System user
              })),
            },
          },
        });

        const pointSalePermissions = await tenantDb.permission.findMany({
          where: {
            resource: 'point-sale',
            action: { in: ['create', 'read'] },
            isActive: true,
          },
        });

        // 8.4. Crear rol de Punto de Venta (sin permisos o con permisos específicos)
        await tenantDb.role.create({
          data: {
            name: 'point_sale',
            description: 'Role for point of sale users',
            scope: 'STATION',
            permissions: {
              create: pointSalePermissions.map((permission) => ({
                permissionId: permission.id,
                grantedAt: new Date(),
                grantedBy: 1,
              })),
            },
          },
        });

        // 9. Usar el servicio de usuarios para crear el usuario administrador
        const user = await this.usersService.create({
          name: client.name,
          lastName: 'Admin',
          email: client.email,
          password: password,
          post: 'Administrador',
          status: Status.ACTIVE,
          employe_number: 'ADMIN-001',
          whatsapp: client.whatsapp || '',
          address: 'Dirección principal',
          blood_type: 'No especificado',
          emergency_number: 'No especificado',
          client_id: clientId,
          id_roles: [adminRole.id], // Assign the administrator role
        }, clientId);

        //8.1 crear estacion Main Store
        await tenantDb.typeStation.create({
          data: {
            type: "Main Storage ",
            shedule: "Monday to Friday, 9 AM to 5 PM",
            id_user: user.id,
            days_attention: "Monday, Tuesday, Wednesday, Thursday, Friday"
          }
        })

        // 8.2 crear configuracion inicial
        await tenantDb.configuration.create({
          data: {
            beverage_tax: '18%',
            stock: 100,
            name_label: 'Standard label',
            message_sale: 'Thank you for your purchase',
            id_user: user.id,
          }
        })

        this.logger.log(`Base de datos ${dbName} creada exitosamente con usuario administrador ${client.email}`);
        await this.mailService.sendWelcomeEmail(client.email, client.name, password);
        return connectionUrl;
      } finally {
        // Limpiar archivo temporal
        await unlink(tempEnvPath).catch(() => { });
      }
    } catch (error) {
      this.logger.error(`Error al crear la base de datos del cliente: ${error.message}`);

      // Actualizar estado si hay error
      try {
        await this.prisma.client.update({
          where: { id: clientId },
          data: { db_status: 'SUSPENDED' },
        });
      } catch (updateError) {
        this.logger.error(`Error al actualizar estado del cliente: ${updateError.message}`);
      }

      throw new Error(`No se pudo crear la base de datos: ${error.message}`);
    }
  }

  /**
   * Genera una contraseña segura compatible con URLs para bases de datos
   * Evita caracteres problemáticos para conexiones de bases de datos
   */
  private generateDatabasePassword(length: number): string {
    // Caracteres seguros que no causan problemas en URLs de conexión
    const safeChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._';
    let password = '';

    // Asegurar que la contraseña tenga al menos un caracter de cada tipo
    password += safeChars.charAt(Math.floor(Math.random() * 26)); // Mayúscula
    password += safeChars.charAt(Math.floor(Math.random() * 26) + 26); // Minúscula
    password += safeChars.charAt(Math.floor(Math.random() * 10) + 52); // Número

    // Completar el resto de la contraseña
    for (let i = password.length; i < length; i++) {
      password += safeChars.charAt(Math.floor(Math.random() * safeChars.length));
    }

    // Mezclar los caracteres para evitar un patrón predecible
    return password.split('').sort(() => 0.5 - Math.random()).join('');
  }
}