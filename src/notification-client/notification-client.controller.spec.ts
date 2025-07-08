import { Test, TestingModule } from '@nestjs/testing';
import { NotificationClientController } from './notification-client.controller';
import { NotificationClientService } from './notification-client.service';

describe('NotificationClientController', () => {
  let controller: NotificationClientController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [NotificationClientController],
      providers: [NotificationClientService],
    }).compile();

    controller = module.get<NotificationClientController>(NotificationClientController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
