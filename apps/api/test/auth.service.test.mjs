import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../dist/auth/auth.service.js';
import { TwilioVerificationService } from '../dist/auth/twilio-verification.service.js';
import { UsersService } from '../dist/users/users.service.js';

const user = {
  id: '00a235dd-3c11-4bd7-a32b-d3e171ad01c9',
  phoneNumber: '+959250123456',
  phoneVerifiedAt: new Date('2026-12-04T00:00:00.000Z'),
  displayName: null,
  township: null,
  createdAt: new Date('2026-12-04T00:00:00.000Z'),
  updatedAt: new Date('2026-12-04T00:00:00.000Z'),
};

function createService({
  isCodeApproved = true,
  sessionRecord = undefined,
} = {}) {
  const calls = {
    starts: [],
    checks: [],
    upserts: [],
    createdSessions: [],
    updatedSessions: [],
    updatedSessionCount: 1,
  };
  const prisma = {
    user: {
      upsert: async (args) => {
        calls.upserts.push(args);
        return user;
      },
    },
    refreshSession: {
      create: async (args) => calls.createdSessions.push(args),
      findUnique: async () => sessionRecord,
      updateMany: async (args) => {
        calls.updatedSessions.push(args);
        return { count: calls.updatedSessionCount };
      },
    },
  };
  const verification = {
    start: async (phoneNumber) => calls.starts.push(phoneNumber),
    check: async (phoneNumber, code) => {
      calls.checks.push({ phoneNumber, code });
      return isCodeApproved;
    },
  };
  const jwtService = {
    signAsync: async () => 'test-access-token',
  };

  return {
    calls,
    service: new AuthService(prisma, verification, jwtService),
  };
}

test('OTP start normalizes a valid Myanmar number to E.164', async () => {
  const { calls, service } = createService();

  const result = await service.startVerification('09 250 123 456');

  assert.deepEqual(result, {
    phoneNumber: '+959250123456',
    status: 'pending',
  });
  assert.deepEqual(calls.starts, ['+959250123456']);
});

test('OTP verification rejects an invalid code without creating a user', async () => {
  const { calls, service } = createService({ isCodeApproved: false });

  await assert.rejects(
    service.verifyCode('09 250 123 456', '123456'),
    (error) => error.getStatus() === 401,
  );
  assert.equal(calls.upserts.length, 0);
  assert.equal(calls.createdSessions.length, 0);
});

test('approved OTP creates a verified profile and stores only a hashed refresh token', async () => {
  const { calls, service } = createService();

  const result = await service.verifyCode('09 250 123 456', '123456');

  assert.equal(result.user.phoneNumber, '+959250123456');
  assert.equal(result.accessToken, 'test-access-token');
  assert.ok(result.user.phoneVerifiedAt);
  assert.equal(calls.upserts.length, 1);
  assert.equal(calls.createdSessions.length, 1);
  const storedHash = calls.createdSessions[0].data.tokenHash;
  assert.equal(storedHash, createHash('sha256').update(result.refreshToken).digest('hex'));
  assert.notEqual(storedHash, result.refreshToken);
});

test('refresh rotates the opaque refresh token', async () => {
  const currentToken = 'current-refresh-token';
  const currentHash = createHash('sha256').update(currentToken).digest('hex');
  const sessionRecord = {
    id: 'session-id',
    userId: user.id,
    tokenHash: currentHash,
    expiresAt: new Date(Date.now() + 60_000),
    user,
  };
  const { calls, service } = createService({ sessionRecord });

  const result = await service.refresh(currentToken);

  assert.equal(result.accessToken, 'test-access-token');
  assert.notEqual(result.refreshToken, currentToken);
  assert.equal(calls.updatedSessions.length, 1);
  assert.equal(
    calls.updatedSessions[0].data.tokenHash,
    createHash('sha256').update(result.refreshToken).digest('hex'),
  );
  assert.equal(calls.updatedSessions[0].where.tokenHash, currentHash);
});

test('refresh rejects a token if another request already rotated it', async () => {
  const currentToken = 'current-refresh-token';
  const sessionRecord = {
    id: 'session-id',
    userId: user.id,
    tokenHash: createHash('sha256').update(currentToken).digest('hex'),
    expiresAt: new Date(Date.now() + 60_000),
    user,
  };
  const { calls, service } = createService({ sessionRecord });
  calls.updatedSessionCount = 0;

  await assert.rejects(
    service.refresh(currentToken),
    (error) => error.getStatus() === 401,
  );
  assert.equal(calls.updatedSessions.length, 1);
});

test('phone verification reports missing Twilio configuration instead of faking delivery', async () => {
  const provider = new TwilioVerificationService(new ConfigService({}));

  await assert.rejects(
    provider.start('+959250123456'),
    (error) => error.getStatus() === 503,
  );
});

test('profile updates trim values and allow clearing a township', async () => {
  let updateArgs;
  const prisma = {
    user: {
      update: async (args) => {
        updateArgs = args;
        return user;
      },
    },
  };
  const service = new UsersService(prisma);

  await service.updateProfile(user.id, {
    displayName: '  Swap Circle  ',
    township: '  ',
  });

  assert.deepEqual(updateArgs, {
    where: { id: user.id },
    data: { displayName: 'Swap Circle', township: null },
  });
});
