import { Test, TestingModule } from '@nestjs/testing';
import { ClientLabelBottleService } from './client-label-bottle.service';

describe('ClientLabelBottleService', () => {
  let service: ClientLabelBottleService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ClientLabelBottleService],
    }).compile();

    service = module.get<ClientLabelBottleService>(ClientLabelBottleService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
