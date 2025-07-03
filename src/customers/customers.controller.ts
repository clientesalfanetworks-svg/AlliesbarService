import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import CreateCustomerDto from './dto/createCustomer.dto';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { ApiBearerAuth } from '@nestjs/swagger';
import { RolesGuard } from 'src/auth/guard/role.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { CustomersService } from './customers.service';

@Controller('customers')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CustomersController {

    constructor(
        private readonly customerService: CustomersService
    ){}

    @Post('create')
    async createCustomer(@Body() data: CreateCustomerDto, @Req() req) {
        // Extraer clientId del token JWT
        const clientId = req.user.clientId;

        return await this.customerService.createCustomer(data, clientId);

    }
}
