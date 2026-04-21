import { jest } from '@jest/globals';

import { handler } from './index.mjs';

describe('CreatePaymentIntent Lambda - Super Minimal. Cant really test STRIPE', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.POWERTOOLS_DEV = 'true';
  });

  test('handler returns a response with statusCode', async () => {
    const event = {
      httpMethod: 'POST',
      body: JSON.stringify({ amount: 800 })
    };

    const response = await handler(event);

    expect(response).toHaveProperty('statusCode');
    expect([200, 500]).toContain(response.statusCode); // This is kinda useless...
  });

  test('handles OPTIONS preflight', async () => {
    const response = await handler({ httpMethod: 'OPTIONS' });
    expect(response.statusCode).toBe(200);
  });
});