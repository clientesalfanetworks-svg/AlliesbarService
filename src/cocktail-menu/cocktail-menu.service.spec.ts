import { Test, TestingModule } from '@nestjs/testing';
import { CocktailMenuService } from './cocktail-menu.service';

describe('CocktailMenuService', () => {
  let service: CocktailMenuService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CocktailMenuService],
    }).compile();

    service = module.get<CocktailMenuService>(CocktailMenuService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
