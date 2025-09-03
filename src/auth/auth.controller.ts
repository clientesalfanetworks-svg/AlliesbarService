import { Controller, Post, Body, HttpCode, HttpStatus, Get, Headers, UnauthorizedException, UseGuards, Request, Param, Delete } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto, LoginSuperDto } from './dto/create-auth.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { TokenService } from './token/token.service';
import { WebAuthnService } from 'src/web-authn-credential/service/webathn.service';
import { JwtAuthGuard } from './guard/wt-auth.guard';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ValidOtpDto } from './dto/valid-otp.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly tokenService: TokenService,
    private readonly webAuthnService: WebAuthnService,
  ) { }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Autenticar usuario' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Login exitoso' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Credenciales inválidas' })
  async login(@Body() loginDto: LoginDto) {
    const response = await this.authService.login(loginDto);
    console.log('Login response:', response); // Log para depuración
    return response;
  }

  @Post('login-super')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Autenticar super usuario' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Login exitoso' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Credenciales inválidas' })
  async loginSuper(@Body() loginSuperDto: LoginSuperDto) {
    return this.authService.loginSuper(loginSuperDto);
  }

  @Get('validate-token')
  @ApiOperation({ summary: 'Validar token JWT' })
  @ApiBearerAuth()
  async validateToken(@Headers('authorization') authHeader: string) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token no proporcionado');
    }

    const token = authHeader.split(' ')[1];
    return this.tokenService.validateToken(token);
  }

  // WebAuthn - Login con llave biométrica
  @Post('login-key/start')
  @HttpCode(200)
  @ApiOperation({ summary: 'Iniciar login con llave de seguridad' })
  startKeyLogin() {
    return this.webAuthnService.startLogin();
  }

  @Post('login-key/verify')
  @HttpCode(200)
  @ApiOperation({ summary: 'Verificar y autenticar con llave de seguridad' })
  verifyKeyLogin(@Body() data: {
    challengeId: string,
    credentialId: string,
    authenticatorData: string,
    signature: string,
    clientDataJSON: string
  }) {
    return this.webAuthnService.verifyAndLogin(data);
  }

  // WebAuthn - Registro de credenciales (Nuevos endpoints)
  @Post('webauthn/start-registration')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Iniciar registro de credencial biométrica' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Inicio de registro exitoso' })
  async startWebAuthnRegistration(@Request() req) {
    return this.webAuthnService.startRegistration(req.user.sub, req.user.clientId);
  }

  @Post('webauthn/complete-registration')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Completar registro de credencial biométrica' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Registro completado exitosamente' })
  async completeWebAuthnRegistration(
    @Body() data: any,
    @Request() req
  ) {
    return this.webAuthnService.completeRegistration(data, req.user.clientId);
  }

  @Post('webauthn/register')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Registrar credencial biométrica (método directo)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Credencial registrada exitosamente' })
  async registerWebAuthnCredential(
    @Body() credentialData: any,
    @Request() req
  ) {
    return this.webAuthnService.registerCredential(
      req.user.sub,
      credentialData,
      req.user.clientId
    );
  }

  @Get('webauthn/credentials')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener credenciales biométricas del usuario' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Credenciales obtenidas exitosamente' })
  async getUserCredentials(@Request() req) {
    return this.webAuthnService.getUserCredentials(req.user.sub, req.user.clientId);
  }

  @Delete('webauthn/credentials/:id')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar una credencial biométrica' })
  @ApiParam({ name: 'id', description: 'ID de la credencial a eliminar' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Credencial eliminada exitosamente' })
  async deleteCredential(@Param('id') id: string, @Request() req) {
    return this.webAuthnService.deleteCredential(
      parseInt(id),
      req.user.sub,
      req.user.clientId
    );
  }

  @Post('forgot-password')
  @HttpCode(200)
  @ApiOperation({ summary: 'Iniciar proceso de recuperación de contraseña' })
  @ApiResponse({ status: HttpStatus.OK, description: 'OTP enviado si el email existe' })
  async forgotPassword(@Body() body: ForgotPasswordDto) {
    return  await this.authService.requestPasswordReset(body.email);
  }

  @Post('reset-password')
  @HttpCode(200)
  @ApiOperation({ summary: 'Restablecer la contraseña usando OTP' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Contraseña restablecida exitosamente' })
  async resetPassword(
    @Body() data: ResetPasswordDto,
  ) {
    return this.authService.resetPasswordWithOtp(data);
  }


  @Post('validate-otp')
  @HttpCode(200)
  @ApiOperation({ summary: 'Validar OTP sin cambiar contraseña' })
  @ApiResponse({ status: HttpStatus.OK, description: 'OTP válido' })
  async validateOtp(
    @Body() data: ValidOtpDto,

  ) {
    return this.authService.validateOtp(data);
  }
}