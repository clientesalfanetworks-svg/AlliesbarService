import { Module } from '@nestjs/common';
import { CocktailMenuService } from './cocktail-menu.service';
import { CocktailMenuController } from './cocktail-menu.controller';
import { ImagesModule } from 'src/images/images.module';
import { PaginationModule } from 'src/common/service/pagination/pagination.module';
import { FinderService } from './service/finder.service';

@Module({
  imports: [
    ImagesModule,
    PaginationModule
  ],
  controllers: [CocktailMenuController],
  providers: [
    CocktailMenuService,
    FinderService
  ],
})
export class CocktailMenuModule { }
