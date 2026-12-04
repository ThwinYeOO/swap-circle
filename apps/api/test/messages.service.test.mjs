import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MessagesService } from '../dist/messages/messages.service.js';

const borrowerId = '00a235dd-3c11-4bd7-a32b-d3e171ad01c9';
const ownerId = '00a235dd-3c11-4bd7-a32b-d3e171ad01ca';
const listingId = '00a235dd-3c11-4bd7-a32b-d3e171ad01cb';
const conversationId = '00a235dd-3c11-4bd7-a32b-d3e171ad01cc';
const createdAt = new Date('2026-12-04T00:00:00.000Z');

const listing = { id: listingId, ownerId };
const conversation = {
  id: conversationId,
  listingId,
  borrowerId,
  ownerId,
  createdAt,
  updatedAt: createdAt,
  listing: {
    id: listingId,
    title: 'Weekend camera',
    category: 'ELECTRONICS',
    township: 'Bahan',
  },
  borrower: { id: borrowerId, displayName: 'Aye' },
  owner: { id: ownerId, displayName: 'Mya' },
};
const incomingMessage = {
  id: '00a235dd-3c11-4bd7-a32b-d3e171ad01cd',
  conversationId,
  senderId: borrowerId,
  body: 'Is the camera available this weekend?',
  createdAt,
  readAt: null,
};

function createService({
  listingRecord = listing,
  conversationRecord = conversation,
  member = true,
} = {}) {
  const calls = {
    listingFindFirst: [],
    conversationUpsert: [],
    conversationFindFirst: [],
    conversationFindMany: [],
    conversationUpdate: [],
    messageCreate: [],
    messageUpdateMany: [],
  };
  const tx = {
    listing: {
      findFirst: async (args) => {
        calls.listingFindFirst.push(args);
        return listingRecord;
      },
    },
    conversation: {
      upsert: async (args) => {
        calls.conversationUpsert.push(args);
        return { id: conversationId };
      },
      findFirst: async (args) => {
        calls.conversationFindFirst.push(args);
        return member
          ? {
              ...conversationRecord,
              messages: [incomingMessage],
              _count: { messages: 1 },
            }
          : null;
      },
      findMany: async (args) => {
        calls.conversationFindMany.push(args);
        return [
          {
            ...conversationRecord,
            messages: [incomingMessage],
            _count: { messages: 1 },
          },
        ];
      },
      update: async (args) => {
        calls.conversationUpdate.push(args);
        return conversationRecord;
      },
    },
    message: {
      create: async (args) => {
        calls.messageCreate.push(args);
        return {
          ...incomingMessage,
          ...args.data,
          id: incomingMessage.id,
          readAt: null,
        };
      },
      updateMany: async (args) => {
        calls.messageUpdateMany.push(args);
        return { count: 1 };
      },
    },
  };
  const prisma = {
    ...tx,
    $transaction: async (operation) => operation(tx),
  };
  return { calls, service: new MessagesService(prisma) };
}

test('starting a conversation creates its initial message and ties it to the active listing', async () => {
  const { calls, service } = createService();

  const result = await service.start(borrowerId, {
    listingId,
    body: 'Is the camera available this weekend?',
  });

  assert.deepEqual(result, { conversationId });
  assert.deepEqual(calls.listingFindFirst[0].where, {
    id: listingId,
    status: 'ACTIVE',
  });
  assert.deepEqual(calls.conversationUpsert[0].where, {
    listingId_borrowerId: { listingId, borrowerId },
  });
  assert.equal(calls.messageCreate[0].data.senderId, borrowerId);
  assert.equal(calls.messageCreate[0].data.body, 'Is the camera available this weekend?');
  assert.equal(calls.conversationUpdate[0].where.id, conversationId);
});

test('a listing owner cannot start a conversation with themselves', async () => {
  const { calls, service } = createService({
    listingRecord: { ...listing, ownerId: borrowerId },
  });

  await assert.rejects(
    service.start(borrowerId, { listingId, body: 'Hello' }),
    (error) => error.getStatus() === 400,
  );
  assert.equal(calls.conversationUpsert.length, 0);
});

test('a paused or missing listing cannot start a new conversation', async () => {
  const { calls, service } = createService({ listingRecord: null });

  await assert.rejects(
    service.start(borrowerId, { listingId, body: 'Hello' }),
    (error) => error.getStatus() === 404,
  );
  assert.equal(calls.listingFindFirst[0].where.status, 'ACTIVE');
  assert.equal(calls.conversationUpsert.length, 0);
});

test('the inbox returns the other participant, latest message, and unread count', async () => {
  const { calls, service } = createService();

  const [result] = await service.list(borrowerId);

  assert.equal(result.otherParticipant.id, ownerId);
  assert.equal(result.listing.title, 'Weekend camera');
  assert.equal(result.lastMessage?.body, incomingMessage.body);
  assert.equal(result.unreadCount, 1);
  assert.deepEqual(calls.conversationFindMany[0].where, {
    OR: [{ borrowerId }, { ownerId: borrowerId }],
  });
});

test('opening a conversation requires membership and marks incoming messages read', async () => {
  const { calls, service } = createService();

  const result = await service.get(ownerId, conversationId);

  assert.equal(result.otherParticipant.id, borrowerId);
  assert.equal(result.unreadCount, 0);
  assert.ok(result.messages[0].readAt);
  assert.ok(Date.parse(result.messages[0].readAt) >= createdAt.getTime());
  assert.deepEqual(calls.messageUpdateMany[0].where, {
    id: { in: [incomingMessage.id] },
    conversationId,
  });
});

test('a conversation participant can reply and moves the thread to the top of the inbox', async () => {
  const { calls, service } = createService();

  const result = await service.send(ownerId, conversationId, 'Yes, it is available.');

  assert.equal(result.senderId, ownerId);
  assert.equal(result.body, 'Yes, it is available.');
  assert.equal(calls.conversationFindFirst[0].where.OR[1].ownerId, ownerId);
  assert.equal(calls.conversationUpdate[0].where.id, conversationId);
});

test('a nonparticipant cannot read or send messages in a conversation', async () => {
  const { calls, service } = createService({ member: false });

  await assert.rejects(
    service.get('another-user', conversationId),
    (error) => error.getStatus() === 404,
  );
  await assert.rejects(
    service.send('another-user', conversationId, 'Hello'),
    (error) => error.getStatus() === 404,
  );
  assert.equal(calls.messageCreate.length, 0);
});
