import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';

@Injectable()
export class CustomersService {
    private readonly logger = new Logger(CustomersService.name);

    constructor(
        private prisma: PrismaService,
        private tenantPrisma: TenantPrismaService,
    ){}


      /**
   * Obtiene la conexión a la base de datos del cliente
   */
  private async getClientConnection(clientId: number) {
    const client = await this.prisma.client.findUnique({
      where: { id: clientId },
      select: { url_db: true },
    });

    if (!client?.url_db) {
      throw new Error(`Cliente con ID ${clientId} no encontrado o sin base de datos`);
    }

    return this.tenantPrisma.getTenantConnection(client.url_db as string, clientId);
  }

  /**
   * Create a new customer in the client's database
   */
  async createCustomer(createCustomerDto: any, clientId: number): Promise<any> {
    try {
        const tenantDb = await this.getClientConnection(clientId);

        const customerSaved = await tenantDb.customer.create({
            data: {
                name: createCustomerDto.name,
                description: createCustomerDto.description,
            }
        });

        this.logger.log(`Customer created successfully: ${customerSaved.id}`);
        return customerSaved;


    } catch (error) {
        this.logger.error(`Error creating customer: ${error.message}`, error.stack);
        throw new Error(`Error creating customer: ${error.message}`);
    }
  }


}
