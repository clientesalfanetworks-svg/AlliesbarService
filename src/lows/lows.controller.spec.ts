import { Test, TestingModule } from '@nestjs/testing';
import { LowsController } from './lows.controller';
import { LowsService } from './lows.service';

describe('LowsController', () => {
  let controller: LowsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LowsController],
      providers: [LowsService],
    }).compile();

    controller = module.get<LowsController>(LowsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
