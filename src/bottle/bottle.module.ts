import { Module } from '@nestjs/common';
import { BottleService } from './bottle.service';
import { BottleController } from './bottle.controller';
import { AuthModule } from 'src/auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [BottleController],
  providers: [BottleService],
})
export class BottleModule {}
