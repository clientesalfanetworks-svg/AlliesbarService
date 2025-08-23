import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import CreateCustomerDto from './dto/createCustomer.dto';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { ApiBearerAuth } from '@nestjs/swagger';
import { RolesGuard } from 'src/auth/guard/role.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { CustomersService } from './customers.service';
import { RequirePermissions } from 'src/common/decorator/require-permissions/require-permissions.decorator';

const RESOURCE_KEY = 'customer';
enum ACTIONS {
  CREATE = 'create',
}

@Controller('customers')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CustomersController {
  constructor(private readonly customerService: CustomersService) {}

  @Post('create')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.CREATE,
  })
  async createCustomer(@Body() data: CreateCustomerDto, @Req() req) {
    // Extraer clientId del token JWT
    const clientId = req.user.clientId;

    return await this.customerService.createCustomer(data, clientId);
  }
}
