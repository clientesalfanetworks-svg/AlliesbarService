import { Controller, Get, Post, Body, Patch, Param, Delete, Req, NotFoundException, UseGuards } from '@nestjs/common';
import { WebAuthnCredentialService } from './web-authn-credential.service';
import { CreateWebAuthnCredentialDto } from './dto/create-web-authn-credential.dto';
import { UpdateWebAuthnCredentialDto } from './dto/update-web-authn-credential.dto';
import { ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';

@Controller('web-authn-credential')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class WebAuthnCredentialController {
  constructor(private readonly webAuthnCredentialService: WebAuthnCredentialService) { }

  @Post()
  async create(@Body() createWebAuthnCredentialDto: CreateWebAuthnCredentialDto, @Req() req: any) {
    const response = await this.webAuthnCredentialService.create(createWebAuthnCredentialDto, req.user.clientId);
    if (response["status "] === 404) {
      throw new NotFoundException(response["message"]);
    }
  }

  @Get()
  findAll(@Req() req: any) {
    return this.webAuthnCredentialService.findAll(req.user.clientId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() req: any) {
    return this.webAuthnCredentialService.findOne(+id, req.user.clientId);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateWebAuthnCredentialDto: UpdateWebAuthnCredentialDto, @Req() req: any) {
    return this.webAuthnCredentialService.update(+id, updateWebAuthnCredentialDto, req.user.clientId);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: any) {
    return this.webAuthnCredentialService.remove(+id, req.user.clientId);
  }
}
