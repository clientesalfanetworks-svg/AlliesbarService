import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { writeFile, mkdir, access, unlink } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';
import { IMAGES_PATH } from 'src/config/variables';

export interface ImageUploadResult {
  filename: string;
  url: string;
  size: number;
  mimetype: string;
}

export type ImageType = 'bottles' | 'broken' | 'clients' | 'cocktails';

@Injectable()
export class ImagesService {
  private readonly logger = new Logger(ImagesService.name);
  private readonly maxFileSize = 10 * 1024 * 1024; // 10MB
  private readonly allowedMimeRegex = /^image\/(jpeg|jpg|png|webp|pjpeg)$/i;

  constructor() {
    this.ensureUploadDirectory('bottles'); // Asegurar directorio para botellas
    this.ensureUploadDirectory('broken'); // Asegurar directorio para botellas rotas
    this.ensureUploadDirectory('clients'); // Asegurar directorio para logos de clientes
    this.ensureUploadDirectory('cocktails'); // Asegurar directorio para imágenes de cócteles
  }

  /**
   * Asegura que el directorio de uploads existe
   */
  private async ensureUploadDirectory(type: ImageType) {
    const uploadPath = join(IMAGES_PATH, type);
    if (!existsSync(uploadPath)) {
      await mkdir(uploadPath, { recursive: true });
      this.logger.log(`Directorio creado: ${uploadPath}`);
    }
  }

  /**
   * Maneja subida de imagen desde form-data (Multer)
   */
  async handleUpload(file: Express.Multer.File, id: number, type: ImageType, idClient?: number): Promise<ImageUploadResult> {
    try {
      // Validar tipo MIME
      if (!this.allowedMimeRegex.test(file.mimetype)) {
        throw new BadRequestException('Tipo de archivo no permitido');
      }

      // Validar tamaño
      if (file.size > this.maxFileSize) {
        throw new BadRequestException(`Archivo muy grande. Máximo ${this.maxFileSize / (1024 * 1024)}MB`);
      }

      // Generar nombre único
      const extension = file.mimetype.split('/')[1] === 'jpeg' ? 'jpg' : file.mimetype.split('/')[1];
      const filename = `${id}${idClient ?? ""}.${extension}`;
      const filepath = join(IMAGES_PATH, type, filename);

      // Guardar archivo
      await writeFile(filepath, file.buffer);

      this.logger.log(`Imagen guardada: ${filename} en ${type}`);

      return {
        filename,
        url: `/images/${type}/${filename}`,
        size: file.size,
        mimetype: file.mimetype,
      };

    } catch (error) {
      this.logger.error(`Error al procesar imagen multer: ${error.message}`);
      throw error;
    }
  }

  /**
   * Obtiene una imagen del sistema de archivos
   */
  async getImage(filename: string, type: ImageType): Promise<{ buffer: Buffer; mimetype: string }> {
    try {
      const filepath = join(IMAGES_PATH, type, filename);

      // Verificar que el archivo existe
      await access(filepath);

      // Leer archivo
      const { readFile } = await import('fs/promises');
      const buffer = await readFile(filepath);

      // Determinar mimetype por extensión
      const extension = filename.split('.').pop()?.toLowerCase();
      let mimetype = 'image/jpeg'; // default

      switch (extension) {
        case 'png':
          mimetype = 'image/png';
          break;
        case 'jpg':
        case 'jpeg':
          mimetype = 'image/jpeg';
          break;
        case 'webp':
          mimetype = 'image/webp';
          break;
      }

      return { buffer, mimetype };

    } catch (error) {
      this.logger.error(`Error al obtener imagen ${filename}: ${error.message}`);
      throw new BadRequestException('Imagen no encontrada');
    }
  }

  /**
   * Elimina una imagen del sistema de archivos
   */
  async deleteImage(filename: string, type: ImageType): Promise<void> {
    try {
      const filepath = join(IMAGES_PATH, type, filename);
      await unlink(filepath);
      this.logger.log(`Imagen eliminada: ${filename} de ${type}`);
    } catch (error) {
      this.logger.warn(`No se pudo eliminar imagen ${filename}: ${error.message}`);
    }
  }
}