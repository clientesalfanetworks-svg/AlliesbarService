import { PartialType } from '@nestjs/swagger';
import { CreateCocktailMenuDto } from './create-cocktail-menu.dto';

export class UpdateCocktailMenuDto extends PartialType(CreateCocktailMenuDto) {}
