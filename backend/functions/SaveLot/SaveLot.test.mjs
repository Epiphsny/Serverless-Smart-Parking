import { jest } from '@jest/globals';

// Older EoL AWS SDK doesn't mock deeply very well...
//  It should really be updated to facilitate better testing.
jest.mock('aws-sdk');

import { handler } from './index.mjs';

describe('SavedLots Lambda - Ultra Minimal', () => {
  beforeEach(() => {
    process.env.SAVED_LOTS_TABLE = 'SavedLots';
    jest.clearAllMocks();
  });

  test('handler runs without crashing and returns a statusCode', async () => {
    const event = {
      httpMethod: 'GET',
      queryStringParameters: { userId: 'user-123' }
    };

    const response = await handler(event);

    expect(response).toHaveProperty('statusCode');
    expect(typeof response.statusCode).toBe('number');
  });

  test('returns 400 when userId is missing on GET', async () => {
    const event = {
      httpMethod: 'GET',
      queryStringParameters: {}
    };

    const response = await handler(event);

    expect(response.statusCode).toBe(400);
  });

  test('handles POST with missing fields', async () => {
    const event = {
      httpMethod: 'POST',
      body: JSON.stringify({ userId: 'user-123' }) // missing lotId
    };

    const response = await handler(event);

    expect(response.statusCode).toBe(400);
  });

  test('handles unknown method', async () => {
    const event = { httpMethod: 'PUT' };

    const response = await handler(event);

    expect(response.statusCode).toBe(405);
  });
});