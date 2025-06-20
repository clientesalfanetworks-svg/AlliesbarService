import { Test, TestingModule } from '@nestjs/testing';
import { BottleLabelController } from './bottle-label.controller';
import { BottleLabelService } from './bottle-label.service';

describe('BottleLabelController', () => {
  let controller: BottleLabelController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BottleLabelController],
      providers: [BottleLabelService],
    }).compile();

    controller = module.get<BottleLabelController>(BottleLabelController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
