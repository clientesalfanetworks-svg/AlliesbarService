import { Test, TestingModule } from '@nestjs/testing';
import { BottleLabelService } from './bottle-label.service';

describe('BottleLabelService', () => {
  let service: BottleLabelService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [BottleLabelService],
    }).compile();

    service = module.get<BottleLabelService>(BottleLabelService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
