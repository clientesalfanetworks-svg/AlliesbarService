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

        await tenantDb.configuration.create({
          data: {
            beverage_tax: '18%',
            stock: 100,
            name_label: 'Standard label',
            message_sale: 'Thank you for your purchase',
            id_user: user.id,
          },
        });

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
}
