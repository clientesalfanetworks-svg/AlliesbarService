import { Test, TestingModule } from '@nestjs/testing';
import { InventoryLabelController } from './inventory-label.controller';
import { InventoryLabelService } from './inventory-label.service';

describe('InventoryLabelController', () => {
  let controller: InventoryLabelController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [InventoryLabelController],
      providers: [InventoryLabelService],
    }).compile();

    controller = module.get<InventoryLabelController>(InventoryLabelController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
