import { Test, TestingModule } from '@nestjs/testing';
import { NotificationClientService } from './notification-client.service';

describe('NotificationClientService', () => {
  let service: NotificationClientService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [NotificationClientService],
    }).compile();

    service = module.get<NotificationClientService>(NotificationClientService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
