import { Test, TestingModule } from '@nestjs/testing';
import { LowsService } from './lows.service';

describe('LowsService', () => {
  let service: LowsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LowsService],
    }).compile();

    service = module.get<LowsService>(LowsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
