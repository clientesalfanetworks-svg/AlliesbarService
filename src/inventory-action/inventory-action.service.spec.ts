import { Test, TestingModule } from '@nestjs/testing';
import { InventoryActionService } from './inventory-action.service';

describe('InventoryActionService', () => {
  let service: InventoryActionService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [InventoryActionService],
    }).compile();

    service = module.get<InventoryActionService>(InventoryActionService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
