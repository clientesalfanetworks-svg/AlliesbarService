import { Controller, Get, Param, Req, Res, UseGuards } from '@nestjs/common';
import { ImagesService } from './images.service';
import { Response } from 'express';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';

@Controller('images')
export class ImagesController {
  constructor(private readonly imagesService: ImagesService) { }
  // Endpoint protegido para servir imágenes
  @Get('bottles/:filename')
  async getImage(
    @Param('filename') filename: string,
    @Res() res: Response,
    @Req() req,
  ) {
    try {
      const { buffer, mimetype } = await this.imagesService.getImage(
        filename,
        'bottles',
      );

      res.set({
        'Content-Type': mimetype,
        'Content-Length': buffer.length,
        'Cache-Control': 'public, max-age=60', // Cache por 1 hora
      });

      res.send(buffer);
    } catch (error) {
      res.status(404).json({ message: 'Imagen no encontrada' });
    }
  }

  @Get('broken/:filename')
  @UseGuards(JwtAuthGuard)
  async getBrokenImage(
    @Param('filename') filename: string,
    @Res() res: Response,
    @Req() req,
  ) {
    try {
      const { buffer, mimetype } = await this.imagesService.getImage(
        filename,
        'broken',
      );

      res.set({
        'Content-Type': mimetype,
        'Content-Length': buffer.length,
        'Cache-Control': 'public, max-age=3600', // Cache por 1 hora
      });

      res.send(buffer);
    } catch (error) {
      res.status(404).json({ message: 'Imagen no encontrada' });
    }
  }

  @Get('clients/:filename')
  @UseGuards(JwtAuthGuard)
  async getClientImage(
    @Param('filename') filename: string,
    @Res() res: Response,
    @Req() req,
  ) {
    try {
      const { buffer, mimetype } = await this.imagesService.getImage(
        filename,
        'clients',
      );

      res.set({
        'Content-Type': mimetype,
        'Content-Length': buffer.length,
        'Cache-Control': 'public, max-age=3600', // Cache por 1 hora
      });

      res.send(buffer);
    } catch (error) {
      res.status(404).json({ message: 'Imagen de cliente no encontrada' });
    }
  }

  @Get('cocktails/:filename')
  @UseGuards(JwtAuthGuard)
  async getCocktailsImage(
    @Param('filename') filename: string,
    @Res() res: Response,
    @Req() req,
  ) {
    try {
      const { buffer, mimetype } = await this.imagesService.getImage(
        filename,
        'cocktails',
      );

      res.set({
        'Content-Type': mimetype,
        'Content-Length': buffer.length,
        'Cache-Control': 'public, max-age=3600', // Cache por 1 hora
      });

      res.send(buffer);
    } catch (error) {
      res.status(404).json({ message: 'Imagen de cocktails no encontrada' });
    }
  }
}
