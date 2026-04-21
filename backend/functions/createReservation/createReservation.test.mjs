import { jest } from '@jest/globals';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBDocumentClient, UpdateCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
import { SchedulerClient, CreateScheduleCommand } from '@aws-sdk/client-scheduler';

import { handler } from './index.mjs';

const ddbMock = mockClient(DynamoDBDocumentClient);
const ebMock = mockClient(EventBridgeClient);
const schedulerMock = mockClient(SchedulerClient);

describe('CreateReservation Lambda', () => {
  beforeEach(() => {
    ddbMock.reset();
    ebMock.reset();
    schedulerMock.reset();
    process.env.POWERTOOLS_DEV = 'true';
  });

  test('returns 400 when required fields are missing', async () => {
    const event = {
      requestContext: { http: { method: 'POST' } },
      body: JSON.stringify({ driverId: 'd1', lotId: 'l1' }) // missing spotId and durationMinutes...
    };

    const response = await handler(event);

    expect(response.statusCode).toBe(400);
    expect(JSON.parse(response.body).error).toContain('Missing required fields');
  });

  test('returns 409 when spot is no longer available', async () => {
    ddbMock.on(UpdateCommand).rejects({ name: 'ConditionalCheckFailedException' });

    const event = {
      requestContext: { http: { method: 'POST' } },
      body: JSON.stringify({
        driverId: 'driver-123',
        lotId: 'lot-A',
        spotId: 'spot-456',
        durationMinutes: 60
      })
    };

    const response = await handler(event);

    expect(response.statusCode).toBe(409);
    expect(JSON.parse(response.body).error).toContain('Spot is no longer available');
  });

  test('creates reservation successfully', async () => {
    ddbMock.on(UpdateCommand).resolves({});           // spot claim succeeds...
    ddbMock.on(PutCommand).resolves({});              // reservation write succeeds...
    ebMock.on(PutEventsCommand).resolves({});

    const event = {
      requestContext: { http: { method: 'POST' } },
      body: JSON.stringify({
        driverId: 'driver-123',
        lotId: 'lot-A',
        spotId: 'spot-456',
        durationMinutes: 60
      })
    };

    const response = await handler(event);

    expect(response.statusCode).toBe(201);
    const body = JSON.parse(response.body);
    expect(body).toHaveProperty('reservationId');
    expect(body.driverId).toBe('driver-123');
    expect(body.spotId).toBe('spot-456');
    expect(body.status).toBe('active');
  });

  test('handles OPTIONS preflight', async () => {
    const response = await handler({ requestContext: { http: { method: 'OPTIONS' } } });
    expect(response.statusCode).toBe(200);
  });

  test('returns 400 on invalid JSON body', async () => {
    const event = {
      requestContext: { http: { method: 'POST' } },
      body: 'not valid json'
    };

    const response = await handler(event);
    expect(response.statusCode).toBe(400);
    expect(JSON.parse(response.body).error).toContain('Invalid JSON body');
  });


  test('skips scheduling when ARNs are not configured', async () => {
    ddbMock.on(UpdateCommand).resolves({});
    ddbMock.on(PutCommand).resolves({});
    ebMock.on(PutEventsCommand).resolves({});

    const event = {
      requestContext: { http: { method: 'POST' } },
      body: JSON.stringify({
        driverId: 'driver-123',
        lotId: 'lot-A',
        spotId: 'spot-456',
        durationMinutes: 60
      })
    };

    const response = await handler(event);

    expect(response.statusCode).toBe(201);
    expect(schedulerMock.commandCalls(CreateScheduleCommand).length).toBe(0);
  });
});