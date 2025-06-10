import { Test, TestingModule } from '@nestjs/testing';
import { ClientBottleService } from './client-bottle.service';

describe('ClientBottleService', () => {
  let service: ClientBottleService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ClientBottleService],
    }).compile();

    service = module.get<ClientBottleService>(ClientBottleService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
