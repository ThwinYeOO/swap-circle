import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type {
  ApiSuccess,
  ConversationMessage,
  MessageConversation,
  MessageConversationSummary,
  StartConversationResult,
} from '@swapcircle/shared';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateMessageDto, StartConversationDto } from './dto/create-message.dto';
import { MessagesService } from './messages.service';

@Controller('messages')
@UseGuards(JwtAuthGuard)
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get('conversations')
  async listConversations(
    @Req() request: AuthenticatedRequest,
  ): Promise<ApiSuccess<MessageConversationSummary[]>> {
    return { data: await this.messagesService.list(this.getUserId(request)) };
  }

  @Post('conversations')
  async startConversation(
    @Req() request: AuthenticatedRequest,
    @Body() dto: StartConversationDto,
  ): Promise<ApiSuccess<StartConversationResult>> {
    return {
      data: await this.messagesService.start(this.getUserId(request), dto),
    };
  }

  @Get('conversations/:id')
  async getConversation(
    @Req() request: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) conversationId: string,
  ): Promise<ApiSuccess<MessageConversation>> {
    return {
      data: await this.messagesService.get(
        this.getUserId(request),
        conversationId,
      ),
    };
  }

  @Post('conversations/:id/messages')
  async sendMessage(
    @Req() request: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) conversationId: string,
    @Body() dto: CreateMessageDto,
  ): Promise<ApiSuccess<ConversationMessage>> {
    return {
      data: await this.messagesService.send(
        this.getUserId(request),
        conversationId,
        dto.body,
      ),
    };
  }

  private getUserId(request: AuthenticatedRequest): string {
    if (!request.user) {
      throw new UnauthorizedException('A valid access token is required.');
    }
    return request.user.sub;
  }
}
