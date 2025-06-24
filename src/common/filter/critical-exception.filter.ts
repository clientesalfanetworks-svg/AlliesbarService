import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { writeFile, mkdir, readFile } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';
import { UnknownErrorLog } from './types';

@Catch()
export class CriticalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(CriticalExceptionFilter.name);
  private readonly investigationLogsPath = join(process.cwd(), 'logs', 'execptions');

  constructor() {
    this.ensureLogDirectory();
  }

  async catch(exception: unknown, host: ArgumentsHost): Promise<void> {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    // Si es una HttpException conocida, dejar que NestJS la maneje normalmente
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const responseBody = exception.getResponse();

      // Solo investigar errores 500+ que no sean HttpExceptions típicas
      if (status >= 500) {
        await this.logForSave(exception, request);
      }

      response.status(status).json(responseBody);
      return;
    }

    // Errores desconocidos que definitivamente requieren investigación
    await this.logForSave(exception, request);

    
    response.status(500).json({
      statusCode: 500,
      message: 'Internal server error',
    });
  }

  /**
   * Determina si un error requiere investigación profunda
   */
  private requiresInvestigation(error: any): boolean {
    // Errores que NO requieren investigación (son conocidos)
    const knownErrors = [
      'ValidationError',
      'UnauthorizedException', 
      'ForbiddenException',
      'NotFoundException',
      'ConflictException',
      'BadRequestException',
      'UnprocessableEntityException'
    ];

    // Si es una HttpException conocida con status < 500, no investigar
    if (error instanceof HttpException && error.getStatus() < 500) {
      return false;
    }

    // Si es un error conocido por nombre, no investigar
    if (knownErrors.includes(error.name || error.constructor?.name)) {
      return false;
    }

    // Errores de Prisma conocidos que no requieren investigación
    const knownPrismaErrors = ['P2002', 'P2025', 'P2003']; // Unique, NotFound, ForeignKey
    if (knownPrismaErrors.includes(error.code)) {
      return false;
    }

    return true;
  }

  /**
   * Registra errores
   */
  private async logForSave(error: any, request: Request): Promise<void> {
    if (!this.requiresInvestigation(error)) {
      return;
    }

    const errorLog = this.createExceptionLog(error, request);
    
    try {
      await this.saveExceptionLog(errorLog);
      
    
    } catch (logError) {
      this.logger.error(`Error al guardar log de investigación: ${logError.message}`);
    }
  }

  /**
   * Crea el log estructurado 
   */
  private createExceptionLog(error: any, request: Request): UnknownErrorLog {
    const errorId = this.generateErrorId();
    
    return {
      id: errorId,
      error: {
        name: error.name || 'UnknownError',
        message: error.message || 'Error sin mensaje',
        stack: error.stack || new Error().stack,
        statusCode: error.status || error.statusCode,
      },
      context: {
        timestamp: new Date().toISOString(),
        requestId: request.headers['x-request-id'] as string || errorId,
        method: request.method,
        url: request.url,
        headers: this.sanitizeHeaders(request.headers),
        body: this.sanitizeBody(request.body),
        params: request.params,
        query: request.query,
        user: request.user ? {
          id: (request.user as any).sub || (request.user as any).userId,
          clientId: (request.user as any).clientId,
          email: (request.user as any).email,
          role: (request.user as any).role,
        } : undefined,
        ip: request.ip || request.connection?.remoteAddress || 'unknown',
      },
      isInvestigationWorthy: true,
    };
  }


  /**
   * Sanitiza headers sensibles
   */
  private sanitizeHeaders(headers: any): any {
    const sanitized = { ...headers };

    // Mantener solo headers útiles para debugging
    return {
      'content-type': sanitized['content-type'],
      'user-agent': sanitized['user-agent'],
      'accept': sanitized['accept'],
      'origin': sanitized['origin'],
      'referer': sanitized['referer'],
      'x-forwarded-for': sanitized['x-forwarded-for'],
      'x-real-ip': sanitized['x-real-ip'],
    };
  }

  /**
   * Sanitiza el body removiendo información sensible
   */
  private sanitizeBody(body: any): any {
    if (!body || typeof body !== 'object') return body;
    
    const sanitized = { ...body };
    
    // Campos sensibles que siempre ocultar
    const sensitiveFields = ['password', 'token', 'secret', 'key', 'authorization'];
    
    sensitiveFields.forEach(field => {
      if (sanitized[field]) {
        sanitized[field] = '***HIDDEN***';
      }
    });

    return sanitized;
  }

  /**
   * Guarda el log de la excepción
   */
  private async saveExceptionLog(errorLog: UnknownErrorLog): Promise<void> {
    const fileName = `${new Date().toISOString().split('T')[0]}-exception.json`;
    const filePath = join(this.investigationLogsPath, fileName);
    
    let existingLogs: UnknownErrorLog[] = [];
    
    try {
      const fileContent = await readFile(filePath, 'utf-8');
      existingLogs = JSON.parse(fileContent);
    } catch {
      // Archivo no existe o está vacío
    }

    existingLogs.push(errorLog);
    await writeFile(filePath, JSON.stringify(existingLogs, null, 2));
    
    this.logger.log(`Log de excepcion guardado: ${errorLog.id}`);
  }


  private async ensureLogDirectory(): Promise<void> {
    if (!existsSync(this.investigationLogsPath)) {
      await mkdir(this.investigationLogsPath, { recursive: true });
    }
  }

  private generateErrorId(): string {
    return `INV-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}