import { Body, Controller, FileTypeValidator, Get, MaxFileSizeValidator, Param, ParseFilePipe, ParseIntPipe, Patch, Post, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import CreateInventoryDto from './dto/createInventory.dto';
import { InventoryService } from './inventory.service';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { ApiBearerAuth } from '@nestjs/swagger';
import { ReadInventoryDto } from './dto/readInventory.dto';
import { FileInterceptor } from '@nestjs/platform-express';


@Controller('inventory')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class InventoryController {
    
   
    constructor(
        private readonly inventoryService: InventoryService
    ) { }

    

    @Post('create')
    async createInventory(@Body() data: CreateInventoryDto, @Req() req) {
        const clientId = req.user.clientId;
        const userId = req.user.userId;
        return this.inventoryService.createInventoryBottle(data, clientId, userId);
    }


    @Patch('read/:id')
    async readInventory(@Body() data: ReadInventoryDto, @Req() req,
        @Param('id', new ParseIntPipe()) id: number
    ) {
        const clientId = req.user.clientId;
        const userId = req.user.userId;
        return this.inventoryService.processReadBottle(id, data, clientId, userId);
    }

    // COURTESY

    @Patch('broken/:id')
    @UseInterceptors(FileInterceptor('photo'))
    async brokenInventory(

        @UploadedFile(
            new ParseFilePipe({
                validators: [
                    new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 }), // 10 MB
                    new FileTypeValidator({ fileType: 'image/png|image/jpeg|image/jpg' }),
                ],
            }),
        )
        photo: Express.Multer.File,
        @Req() req,
        @Param('id', new ParseIntPipe()) id: number
    ) {
        const clientId = req.user.clientId;
        const userId = req.user.userId;
        const data = {
            photo: photo
        }


        return this.inventoryService.processBrokenBottle(id, data, clientId, userId);
    }

    @Patch('courtesy/:id')
    async courtesyInventory(@Req() req,
        @Param('id', new ParseIntPipe()) id: number
    ) {
        const clientId = req.user.clientId;
        const userId = req.user.userId;
        return this.inventoryService.processCourtesyBottle(id, clientId, userId);
    }

    @Patch('checkout/:id')
    async checkoutInventory(@Req() req,
        @Param('id', new ParseIntPipe()) id: number
    ) {
        console.log("Checkout Inventory ID++++++++++++:", id);
        const clientId = req.user.clientId;
        const userId = req.user.userId;
        return this.inventoryService.processCheckoutBottle(id, clientId, userId);
    }

    @Get("by-tottle/:id")
    async getExistingBottleById(
        @Param('id', new ParseIntPipe()) id: number,
        @Req() req
    ) {
        const clientId = req.user.clientId;
        return this.inventoryService.getExistingBottleById(id, clientId);
    }

    @Get("/:id")
    async getInventoryById(
        @Param('id', new ParseIntPipe()) id: number,
        @Req() req
    ) {
        const clientId = req.user.clientId;
        return this.inventoryService.getInventoryById(id, clientId);
    }

}
