import { Injectable, Logger } from '@nestjs/common';
import * as QRCode from 'qrcode';
import { join } from 'path';
import { existsSync, mkdirSync } from 'fs';

@Injectable()
export class QrcodeService {
  private readonly logger = new Logger(QrcodeService.name);
  private readonly qrStoragePath = join(process.cwd(), 'uploads', 'qrcodes');

  constructor() {
    // Ensure the QR code storage directory exists
    if (!existsSync(this.qrStoragePath)) {
      mkdirSync(this.qrStoragePath, { recursive: true });
      this.logger.log(
        `Created QR code storage directory: ${this.qrStoragePath}`,
      );
    }
  }

  /**
   * Generate a QR code as a data URL from a string
   */
  async generateQRAsDataURL(data: string): Promise<string> {
    try {
      const qrCodeDataUrl = await QRCode.toDataURL(data, {
        errorCorrectionLevel: 'H',
        margin: 1,
        width: 300,
      });

      // this.logger.log(`Generated QR code data URL for: ${data}`);
      return qrCodeDataUrl;
    } catch (error) {
      this.logger.error(
        `Failed to generate QR code data URL: ${error.message}`,
      );
      throw new Error(`Failed to generate QR code: ${error.message}`);
    }
  }

  /**
   * Generate a QR code as an image file and save it
   */
  async generateQRAsFile(data: string, filename: string): Promise<string> {
    try {
      const filePath = join(this.qrStoragePath, `${filename}.png`);

      await QRCode.toFile(filePath, data, {
        errorCorrectionLevel: 'H',
        margin: 1,
        width: 300,
      });

      this.logger.log(`Generated QR code file for: ${data} at ${filePath}`);
      return filePath;
    } catch (error) {
      this.logger.error(`Failed to generate QR code file: ${error.message}`);
      throw new Error(`Failed to generate QR code: ${error.message}`);
    }
  }

  /**
   * Generate a QR code for a bottle
   */
  async generateBottleQR(bottleId: number): Promise<string> {
    try {
      // Create a URL or deep link for the bottle
      const bottleData = `allies-bar://bottles/${bottleId}`;

      // Generate QR code file
      const fileName = `bottle-${bottleId}`;
      const filePath = await this.generateQRAsFile(bottleData, fileName);

      // Return a relative path or URL that can be stored in the database
      return `/qrcodes/${fileName}.png`;
    } catch (error) {
      this.logger.error(`Failed to generate bottle QR code: ${error.message}`);
      throw new Error(`Failed to generate bottle QR code: ${error.message}`);
    }
  }

  /**
   * Generate a QR code for inventory tracking
   */
  async generateInventoryQR(
    inventoryId: number,
    bottleId: number,
  ): Promise<string> {
    try {
      // Create tracking data that includes both inventory and bottle IDs
      const trackingData = JSON.stringify({
        type: 'inventory',
        inventoryId,
        bottleId,
        timestamp: new Date().toISOString(),
      });

      // Generate QR code file
      const fileName = `inventory-${inventoryId}`;
      const filePath = await this.generateQRAsFile(trackingData, fileName);

      return `/qrcodes/${fileName}.png`;
    } catch (error) {
      this.logger.error(
        `Failed to generate inventory QR code: ${error.message}`,
      );
      throw new Error(`Failed to generate inventory QR code: ${error.message}`);
    }
  }
}
