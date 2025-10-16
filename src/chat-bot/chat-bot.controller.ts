import { Controller, Post, Body, UseGuards, Request } from '@nestjs/common';
import { ChatBotService } from './chat-bot.service';
import { CreateChatBotDto } from './dto/create-chat-bot.dto';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('chat-bot')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ChatBotController {
  constructor(private readonly chatBotService: ChatBotService) { }

  @Post()
  create(@Body() createChatBotDto: CreateChatBotDto, @Request() req,) {
    const db_name = req.user.db_name;
    return this.chatBotService.create(createChatBotDto, db_name);
  }
}
