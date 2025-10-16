import { Injectable, HttpException, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { CreateChatBotDto } from './dto/create-chat-bot.dto';
import { firstValueFrom } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

@Injectable()
export class ChatBotService {
  private readonly logger = new Logger(ChatBotService.name);
  private readonly chatbotEndpoint = 'https://0colqhoft9.execute-api.us-east-1.amazonaws.com/chatbot';

  constructor(private readonly httpService: HttpService) {}

  async create(createChatBotDto: CreateChatBotDto, db_name: string) {
    try {
      const { question } = createChatBotDto;
      this.logger.log(`Sending question to chatbot API: "${question}" for database: ${db_name}`);
      const database = db_name;
      // Hacer la solicitud POST al endpoint externo
      const response = await firstValueFrom(
        this.httpService.post(this.chatbotEndpoint, {
          question,
          database
        }).pipe(
          map(response => response.data),
          catchError(error => {
            this.logger.error(`Error calling chatbot API: ${error.message}`, error.stack);
            throw new HttpException(
              error.response?.data?.message || 'Failed to get answer from chatbot service', 
              error.response?.status || 500
            );
          })
        )
      );
      
      this.logger.log(`Received chatbot response: ${response.answer}`);
      
      return {
        success: true,
        answer: response.answer
      };
    } catch (error) {
      this.logger.error(`Unexpected error in chatbot service: ${error.message}`, error.stack);
      throw new HttpException(
        'An error occurred while processing your question', 
        500
      );
    }
  }
}