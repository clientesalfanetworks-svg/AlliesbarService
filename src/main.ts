import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe());

  // Configuración de CORS simplificada con URLs específicas
  const allowedOrigins = [
    'https://alliesbar.com',
    'https://www.alliesbar.com',
    'https://dev.alliesbar.com',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'https://x1j61sm2-5173.use2.devtunnels.ms'
  ];

  app.enableCors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    preflightContinue: false,
    optionsSuccessStatus: 204,
  });

  // Configuración de Swagger
  const config = new DocumentBuilder()
    .setTitle('AlliesBar API')
    .setDescription('API para el sistema AlliesBar')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document, {
    swaggerOptions: {
      persistAuthorization: true, // Permite que la autorización persista entre recargas
    },
  });

  await app.listen(3000);
}
bootstrap();