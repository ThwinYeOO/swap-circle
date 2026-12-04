import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Prisma } from '@prisma/client';
import { ListingsService } from '../dist/listings/listings.service.js';

const ownerId = '00a235dd-3c11-4bd7-a32b-d3e171ad01c9';
const listing = {
  id: '00a235dd-3c11-4bd7-a32b-d3e171ad01ca',
  ownerId,
  title: 'Cordless drill',
  description: 'A drill with two batteries.',
  category: 'TOOLS',
  township: 'Kamayut',
  pricePerDay: 12000,
  currency: 'MMK',
  status: 'ACTIVE',
  createdAt: new Date('2026-12-04T00:00:00.000Z'),
  updatedAt: new Date('2026-12-04T00:00:00.000Z'),
  owner: { displayName: 'Aye' },
};

function createService({
  matchingListings = [listing],
  total = 1,
  updateCount = 1,
  searchError,
} = {}) {
  const calls = { findMany: [], count: [], create: [], updateMany: [] };
  const prisma = {
    listing: {
      create: async (args) => {
        calls.create.push(args);
        return { ...listing, ...args.data, owner: listing.owner };
      },
      findMany: async (args) => {
        calls.findMany.push(args);
        if (searchError) throw searchError;
        return matchingListings;
      },
      count: async (args) => {
        calls.count.push(args);
        return total;
      },
      updateMany: async (args) => {
        calls.updateMany.push(args);
        return { count: updateCount };
      },
      findUnique: async () => listing,
    },
  };
  return { calls, service: new ListingsService(prisma) };
}

test('listing creation persists the authenticated owner and returns MMK pricing', async () => {
  const { calls, service } = createService();
  const input = {
    title: 'Weekend camera',
    description: 'A camera with a carrying case.',
    category: 'ELECTRONICS',
    township: 'Bahan',
    pricePerDay: 25000,
  };

  const result = await service.create(ownerId, input);

  assert.deepEqual(calls.create[0].data, { ...input, ownerId });
  assert.equal(result.ownerDisplayName, 'Aye');
  assert.equal(result.currency, 'MMK');
  assert.equal(result.status, 'ACTIVE');
});

test('listing search applies text, category, township, sorting, and pagination', async () => {
  const { calls, service } = createService();

  const result = await service.search({
    query: ' drill ',
    category: 'TOOLS',
    township: 'Kamayut',
    sort: 'price_asc',
    page: 2,
    pageSize: 5,
  });

  assert.deepEqual(calls.findMany[0].where, {
    status: 'ACTIVE',
    OR: [
      { title: { contains: 'drill', mode: 'insensitive' } },
      { description: { contains: 'drill', mode: 'insensitive' } },
    ],
    category: 'TOOLS',
    township: { equals: 'Kamayut', mode: 'insensitive' },
  });
  assert.deepEqual(calls.findMany[0].orderBy, [
    { pricePerDay: 'asc' },
    { createdAt: 'desc' },
  ]);
  assert.equal(calls.findMany[0].skip, 5);
  assert.equal(calls.findMany[0].take, 5);
  assert.deepEqual(calls.count[0], { where: calls.findMany[0].where });
  assert.equal(result.total, 1);
  assert.equal(result.items[0].ownerDisplayName, 'Aye');
  assert.equal('status' in result.items[0], false);
});

test('listing search supports high-to-low price and alphabetical sorting', async () => {
  const expectedOrders = {
    price_desc: [{ pricePerDay: 'desc' }, { createdAt: 'desc' }],
    title_asc: [{ title: 'asc' }, { createdAt: 'desc' }],
  };

  for (const [sort, expectedOrder] of Object.entries(expectedOrders)) {
    const { calls, service } = createService({ matchingListings: [] });
    await service.search({ sort });
    assert.deepEqual(calls.findMany[0].orderBy, expectedOrder);
  }
});

test('listing search reports a database connection failure as service unavailable', async () => {
  const searchError = new Prisma.PrismaClientInitializationError(
    "Can't reach database server",
    'test',
    'P1001',
  );
  const { service } = createService({ searchError });

  await assert.rejects(
    service.search({}),
    (error) => error.getStatus() === 503 && error.message.includes('PostgreSQL'),
  );
});

test('listing updates are scoped to the owner', async () => {
  const { calls, service } = createService();

  await service.update(ownerId, listing.id, { status: 'PAUSED' });

  assert.deepEqual(calls.updateMany[0].where, { id: listing.id, ownerId });
  assert.deepEqual(calls.updateMany[0].data, { status: 'PAUSED' });
});

test('listing updates do not reveal another owner’s listing', async () => {
  const { service } = createService({ updateCount: 0 });

  await assert.rejects(
    service.update('another-user-id', listing.id, { status: 'PAUSED' }),
    (error) => error.getStatus() === 404,
  );
});

test('listing update rejects an empty patch', async () => {
  const { service } = createService();

  await assert.rejects(
    service.update(ownerId, listing.id, {}),
    (error) => error.getStatus() === 400,
  );
});
