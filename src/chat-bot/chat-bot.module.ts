import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ChatBotService } from './chat-bot.service';
import { ChatBotController } from './chat-bot.controller';

@Module({
  imports: [
    HttpModule.register({
      timeout: 10000,
      maxRedirects: 5,
    }),
  ],
  controllers: [ChatBotController],
  providers: [ChatBotService],
})
export class ChatBotModule {}