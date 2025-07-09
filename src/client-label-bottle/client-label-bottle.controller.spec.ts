import { Test, TestingModule } from '@nestjs/testing';
import { ClientLabelBottleController } from './client-label-bottle.controller';
import { ClientLabelBottleService } from './client-label-bottle.service';

describe('ClientLabelBottleController', () => {
  let controller: ClientLabelBottleController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ClientLabelBottleController],
      providers: [ClientLabelBottleService],
    }).compile();

    controller = module.get<ClientLabelBottleController>(ClientLabelBottleController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
