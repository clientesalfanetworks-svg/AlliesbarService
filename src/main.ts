import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe());
  app.enableCors(); // Habilitamos CORS para evitar problemas
  
  // Simplificamos la configuración de Swagger
  const config = new DocumentBuilder()
    .setTitle('AlliesBar API')
    .setDescription('API para el sistema AlliesBar')
    .setVersion('1.0')
    .addBearerAuth() // Versión simplificada
    .build();
    
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document, {
    swaggerOptions: {
      persistAuthorization: true, // Mantiene el token entre recargas
    },
  });

  await app.listen(3000);
}
bootstrap();