import { Module } from '@nestjs/common';
import { SuperUserService } from './super-user.service';
import { SuperUserController } from './super-user.controller';
import { PrismaModule } from 'src/prisma/prisma.module';
import { JwtService } from '@nestjs/jwt';

@Module({
  imports: [
    PrismaModule
    ],
  controllers: [SuperUserController],
  providers: [SuperUserService, JwtService],
  exports: [SuperUserService],
})
export class SuperUserModule {}
