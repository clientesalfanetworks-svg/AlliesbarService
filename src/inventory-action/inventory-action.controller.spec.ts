import { Test, TestingModule } from '@nestjs/testing';
import { InventoryActionController } from './inventory-action.controller';
import { InventoryActionService } from './inventory-action.service';

describe('InventoryActionController', () => {
  let controller: InventoryActionController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [InventoryActionController],
      providers: [InventoryActionService],
    }).compile();

    controller = module.get<InventoryActionController>(InventoryActionController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
