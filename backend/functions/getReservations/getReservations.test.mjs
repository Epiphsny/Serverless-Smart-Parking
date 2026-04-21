import { jest } from '@jest/globals';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBDocumentClient, ScanCommand } from '@aws-sdk/lib-dynamodb';

import { handler } from './index.mjs';

const ddbMock = mockClient(DynamoDBDocumentClient);

describe('GetReservations Lambda', () => {
  beforeEach(() => {
    ddbMock.reset();
    process.env.POWERTOOLS_DEV = 'true';
  });

  test('returns 400 when driver_id is missing', async () => {
    const event = {
      queryStringParameters: {}   // no driver_id or driverId
    };

    const response = await handler(event);

    expect(response.statusCode).toBe(400);
    expect(JSON.parse(response.body).error).toContain('Missing required parameter: driver_id');
  });

  test('returns reservations for a driver (happy path)', async () => {
    ddbMock.on(ScanCommand).resolves({
      Items: [
        { reservationId: 'res-001', driverId: 'driver-123', spotId: 'spot-A1', status: 'active' },
        { reservationId: 'res-002', driverId: 'driver-123', spotId: 'spot-B3', status: 'active' },
      ],
      LastEvaluatedKey: undefined
    });

    const event = {
      queryStringParameters: { driver_id: 'driver-123' }
    };

    const response = await handler(event);

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.driverId).toBe('driver-123');
    expect(body.count).toBe(2);
    expect(body.reservations).toHaveLength(2);
    expect(body.reservations[0].reservationId).toBe('res-001'); // sorted
  });

  test('handles pagination with multiple Scan calls', async () => {
    ddbMock
      .on(ScanCommand)
      .resolvesOnce({
        Items: [{ reservationId: 'res-001', driverId: 'driver-123' }],
        LastEvaluatedKey: { pk: '1' }
      })
      .resolvesOnce({
        Items: [{ reservationId: 'res-002', driverId: 'driver-123' }],
        LastEvaluatedKey: undefined
      });

    const event = {
      queryStringParameters: { driverId: 'driver-123' }
    };

    const response = await handler(event);

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.count).toBe(2);
    expect(ddbMock.commandCalls(ScanCommand).length).toBe(2); // Avoids some other janky aws-sdk-client-mock-jest which I'm constantly fighting with...
  });

  test('returns 500 on unexpected error', async () => {
    ddbMock.on(ScanCommand).rejects(new Error('DynamoDB failure'));

    const event = {
      queryStringParameters: { driver_id: 'driver-123' }
    };

    const response = await handler(event);

    expect(response.statusCode).toBe(500);
    expect(JSON.parse(response.body).error).toBe('Failed to fetch reservations');
  });

  test('handles OPTIONS?', async () => {
    // Note: This Lambda doesn't explicitly check for OPTIONS, but we can test it returns something
    const response = await handler({ requestContext: { http: { method: 'OPTIONS' } } });
    expect(response.statusCode).toBeDefined();
  });
});