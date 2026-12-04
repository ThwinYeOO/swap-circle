import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type {
  ConversationMessage,
  MessageConversation,
  MessageConversationSummary,
  StartConversationInput,
  StartConversationResult,
} from '@swapcircle/shared';
import type { Conversation, Listing, Message, User } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';

type ConversationRelations = {
  listing: Pick<Listing, 'id' | 'title' | 'category' | 'township'>;
  borrower: Pick<User, 'id' | 'displayName'>;
  owner: Pick<User, 'id' | 'displayName'>;
  messages: Message[];
  _count: { messages: number };
};

type ConversationWithRelations = Conversation & ConversationRelations;

function toMessage(message: Message): ConversationMessage {
  return {
    id: message.id,
    senderId: message.senderId,
    body: message.body,
    createdAt: message.createdAt.toISOString(),
    readAt: message.readAt?.toISOString() ?? null,
  };
}

@Injectable()
export class MessagesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string): Promise<MessageConversationSummary[]> {
    return this.withDatabase(async () => {
      const conversations = await this.prisma.conversation.findMany({
        where: {
          OR: [{ borrowerId: userId }, { ownerId: userId }],
        },
        include: {
          listing: {
            select: { id: true, title: true, category: true, township: true },
          },
          borrower: { select: { id: true, displayName: true } },
          owner: { select: { id: true, displayName: true } },
          messages: {
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
            take: 1,
          },
          _count: {
            select: {
              messages: {
                where: { senderId: { not: userId }, readAt: null },
              },
            },
          },
        },
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      });

      return conversations.map((conversation) =>
        this.toSummary(conversation, userId),
      );
    });
  }

  async start(
    borrowerId: string,
    input: StartConversationInput,
  ): Promise<StartConversationResult> {
    return this.withDatabase(() =>
      this.prisma.$transaction(async (transaction) => {
        const listing = await transaction.listing.findFirst({
          where: { id: input.listingId, status: 'ACTIVE' },
          select: { id: true, ownerId: true },
        });
        if (!listing) {
          throw new NotFoundException(
            'This listing is not available for a new conversation.',
          );
        }
        if (listing.ownerId === borrowerId) {
          throw new BadRequestException('You cannot message yourself about your listing.');
        }

        const conversation = await transaction.conversation.upsert({
          where: {
            listingId_borrowerId: {
              listingId: listing.id,
              borrowerId,
            },
          },
          create: {
            listingId: listing.id,
            borrowerId,
            ownerId: listing.ownerId,
          },
          update: {},
          select: { id: true },
        });
        const sentAt = new Date();
        await transaction.message.create({
          data: {
            conversationId: conversation.id,
            senderId: borrowerId,
            body: input.body,
            createdAt: sentAt,
          },
        });
        await transaction.conversation.update({
          where: { id: conversation.id },
          data: { updatedAt: sentAt },
        });

        return { conversationId: conversation.id };
      }),
    );
  }

  async get(userId: string, conversationId: string): Promise<MessageConversation> {
    return this.withDatabase(async () => {
      const conversation = await this.prisma.conversation.findFirst({
        where: {
          id: conversationId,
          OR: [{ borrowerId: userId }, { ownerId: userId }],
        },
        include: {
          listing: {
            select: { id: true, title: true, category: true, township: true },
          },
          borrower: { select: { id: true, displayName: true } },
          owner: { select: { id: true, displayName: true } },
          messages: {
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          },
          _count: {
            select: {
              messages: {
                where: { senderId: { not: userId }, readAt: null },
              },
            },
          },
        },
      });
      if (!conversation) {
        throw new NotFoundException('The conversation was not found.');
      }

      const readAt = new Date();
      const unreadIds = conversation.messages
        .filter(
          (message) => message.senderId !== userId && message.readAt === null,
        )
        .map((message) => message.id);
      if (unreadIds.length > 0) {
        await this.prisma.message.updateMany({
          where: { id: { in: unreadIds }, conversationId },
          data: { readAt },
        });
      }

      const messages = conversation.messages.map((message) =>
        toMessage({
          ...message,
          readAt:
            message.senderId !== userId && message.readAt === null
              ? readAt
              : message.readAt,
        }),
      );
      const summary = this.toSummary(
        { ...conversation, _count: { messages: 0 } },
        userId,
      );
      return {
        ...summary,
        lastMessage: messages.at(-1) ?? null,
        unreadCount: 0,
        messages,
      };
    });
  }

  async send(
    senderId: string,
    conversationId: string,
    body: string,
  ): Promise<ConversationMessage> {
    return this.withDatabase(() =>
      this.prisma.$transaction(async (transaction) => {
        const conversation = await transaction.conversation.findFirst({
          where: {
            id: conversationId,
            OR: [{ borrowerId: senderId }, { ownerId: senderId }],
          },
          select: { id: true },
        });
        if (!conversation) {
          throw new NotFoundException('The conversation was not found.');
        }

        const sentAt = new Date();
        const message = await transaction.message.create({
          data: { conversationId, senderId, body, createdAt: sentAt },
        });
        await transaction.conversation.update({
          where: { id: conversationId },
          data: { updatedAt: sentAt },
        });
        return toMessage(message);
      }),
    );
  }

  private toSummary(
    conversation: ConversationWithRelations,
    userId: string,
  ): MessageConversationSummary {
    const otherParticipant =
      conversation.borrowerId === userId
        ? conversation.owner
        : conversation.borrower;
    return {
      id: conversation.id,
      listing: conversation.listing,
      otherParticipant,
      lastMessage: conversation.messages[0]
        ? toMessage(conversation.messages[0])
        : null,
      unreadCount: conversation._count.messages,
      updatedAt: conversation.updatedAt.toISOString(),
    };
  }

  private async withDatabase<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientInitializationError) {
        throw new ServiceUnavailableException(
          'Messaging is temporarily unavailable. Ensure PostgreSQL is running and migrations are applied.',
        );
      }
      throw error;
    }
  }
}
