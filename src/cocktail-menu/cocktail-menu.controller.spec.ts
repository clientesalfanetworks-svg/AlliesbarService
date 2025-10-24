import { Test, TestingModule } from '@nestjs/testing';
import { CocktailMenuController } from './cocktail-menu.controller';
import { CocktailMenuService } from './cocktail-menu.service';

describe('CocktailMenuController', () => {
  let controller: CocktailMenuController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CocktailMenuController],
      providers: [CocktailMenuService],
    }).compile();

    controller = module.get<CocktailMenuController>(CocktailMenuController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
