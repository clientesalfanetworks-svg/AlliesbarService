import { Test, TestingModule } from '@nestjs/testing';
import { InventoryLabelService } from './inventory-label.service';

describe('InventoryLabelService', () => {
  let service: InventoryLabelService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [InventoryLabelService],
    }).compile();

    service = module.get<InventoryLabelService>(InventoryLabelService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
