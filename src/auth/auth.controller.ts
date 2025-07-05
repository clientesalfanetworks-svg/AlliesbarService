import { Controller, Post, Body, HttpCode, HttpStatus, Get, Headers, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto, LoginSuperDto } from './dto/create-auth.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { TokenService } from './token/token.service';
import { WebAuthnService } from 'src/web-authn-credential/service/webathn.service';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService,
    private readonly tokenService: TokenService,
    private readonly webAuthnService: WebAuthnService,

  ) { }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Autenticar usuario' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Login exitoso' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Credenciales inválidas' })
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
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
}