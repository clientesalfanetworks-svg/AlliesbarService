import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req, ConflictException, ParseIntPipe, UseInterceptors, UploadedFile, Query, ValidationPipe } from '@nestjs/common';
import { CocktailMenuService } from './cocktail-menu.service';
import { CreateCocktailMenuDto } from './dto/create-cocktail-menu.dto';
import { UpdateCocktailMenuDto } from './dto/update-cocktail-menu.dto';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { FilterCocktailDto, PaginatedCocktailQueryDto } from './dto/filter-cocktail.dto';
import { FinderService } from './service/finder.service';
import { RequirePermissions } from 'src/common/decorator/require-permissions/require-permissions.decorator';
const RESOURCE_KEY = 'cocktail-menu';
enum ACTIONS {
  CREATE = 'create',
  UPDATE = 'update',
  READ = 'read',
}


@Controller('cocktail-menu')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CocktailMenuController {
  constructor(
    private readonly cocktailMenuService: CocktailMenuService,
    private readonly finderService: FinderService
  ) { }

  @Post()
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.CREATE })
  @UseInterceptors(FileInterceptor('photo'))
  async create(
    @Body() createCocktailMenuDto: any, // accept any to pre-process form-data
    @Req() req: any,
    @UploadedFile() photoFile?: Express.Multer.File
  ) {
    const parsed = this.parseFormData(createCocktailMenuDto);
    parsed.id_user = req.user.userId;
    const response = await this.cocktailMenuService.create(parsed as CreateCocktailMenuDto, req.user.clientId, photoFile);
    if (response['status'] === 409) throw new ConflictException(response['message']);
    return response;
  }

  @Get('paginated')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.READ })
  @ApiOperation({ summary: 'Paginated cocktails' })
  @ApiResponse({ status: 200, description: 'Paginated list' })
  async findPaginated(
    @Req() req: any,
    @Query(new ValidationPipe({ transform: true, whitelist: true })) query: PaginatedCocktailQueryDto,
  ) {
    const clientId = req.user.clientId;
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    // Remove undefined keys from filters
    const filters: FilterCocktailDto = { ...query };
    delete (filters as any).page;
    delete (filters as any).limit;

    Object.keys(filters).forEach((k) => (filters as any)[k] === undefined && delete (filters as any)[k]);

    return this.finderService.paginate(filters, clientId, page, limit);
  }


  @Get()
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.READ })
  findAll(@Req() req: any) {
    return this.cocktailMenuService.findAll(req.user.clientId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.cocktailMenuService.findOne(id, req.user.clientId);
  }

  @Patch(':id')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.UPDATE})
  @UseInterceptors(FileInterceptor('photo'))
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateCocktailMenuDto: any,
    @Req() req: any,
    @UploadedFile() photoFile?: Express.Multer.File
  ) {
    const userId = req.user.userId;
    updateCocktailMenuDto.id_user = userId;
    const parsed = this.parseFormData(updateCocktailMenuDto);
    return this.cocktailMenuService.update(id, parsed as UpdateCocktailMenuDto, req.user.clientId, photoFile);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.cocktailMenuService.remove(id, req.user.clientId);
  }

  // helper
  private parseFormData(body: any): any {
    const parsed = { ...body };

    if (typeof parsed.bottles === 'string') {
      try { parsed.bottles = JSON.parse(parsed.bottles); } catch { parsed.bottles = []; }
    }
    if (typeof parsed.supplies === 'string') {
      try { parsed.supplies = JSON.parse(parsed.supplies); } catch { parsed.supplies = []; }
    }

    if (parsed.price_sale !== undefined) parsed.price_sale = Number(parsed.price_sale);
    if (parsed.cost !== undefined) parsed.cost = Number(parsed.cost);

    if (typeof parsed.isAlcoholic === 'string') {
      parsed.isAlcoholic = parsed.isAlcoholic.toLowerCase() === 'true';
    } else if (parsed.isAlcoholic !== undefined) {
      parsed.isAlcoholic = Boolean(parsed.isAlcoholic);
    }

    return parsed;
  }
}
