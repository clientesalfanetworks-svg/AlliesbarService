import { Test, TestingModule } from '@nestjs/testing';
import { ClientBottleController } from './client-bottle.controller';
import { ClientBottleService } from './client-bottle.service';

describe('ClientBottleController', () => {
  let controller: ClientBottleController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ClientBottleController],
      providers: [ClientBottleService],
    }).compile();

    controller = module.get<ClientBottleController>(ClientBottleController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
