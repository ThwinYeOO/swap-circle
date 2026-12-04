import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../dist/main.js';

let app;
let baseUrl;

before(async () => {
  app = await createApp();
  await app.listen(0, '127.0.0.1');
  const address = app.getHttpServer().address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await app?.close();
});

test('GET /api/v1/health returns the shared success envelope', async () => {
  const response = await fetch(`${baseUrl}/api/v1/health`);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { data: { status: 'ok' } });
});

test('unknown routes return the shared error envelope', async () => {
  const response = await fetch(`${baseUrl}/api/v1/not-found`);

  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), {
    error: {
      code: 'HTTP_404',
      message: 'Cannot GET /api/v1/not-found',
    },
  });
});

test('profile endpoints reject requests without an access token', async () => {
  const response = await fetch(`${baseUrl}/api/v1/users/me`);

  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), {
    error: {
      code: 'HTTP_401',
      message: 'A valid access token is required.',
    },
  });
});

test('OTP start rejects phone numbers outside Myanmar before calling an SMS provider', async () => {
  const response = await fetch(`${baseUrl}/api/v1/auth/otp/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phoneNumber: '+14155552671' }),
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: {
      code: 'HTTP_400',
      message: 'Enter a valid Myanmar phone number.',
    },
  });
});

test('owner listing routes reject requests without an access token', async () => {
  const response = await fetch(`${baseUrl}/api/v1/listings/mine`);

  assert.equal(response.status, 401);
  assert.equal((await response.json()).error.code, 'HTTP_401');
});

test('message routes reject requests without an access token', async () => {
  const response = await fetch(`${baseUrl}/api/v1/messages/conversations`);

  assert.equal(response.status, 401);
  assert.equal((await response.json()).error.code, 'HTTP_401');
});

test('listing search rejects unknown categories before querying the database', async () => {
  const response = await fetch(`${baseUrl}/api/v1/listings?category=NOT_A_CATEGORY`);

  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, 'HTTP_400');
});
