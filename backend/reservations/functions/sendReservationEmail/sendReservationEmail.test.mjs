import { jest } from '@jest/globals';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBClient, GetItemCommand } from '@aws-sdk/client-dynamodb';
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';

import { handler } from './index.mjs';

const dynamoMock = mockClient(DynamoDBClient);
const sesMock = mockClient(SESv2Client);

describe('SendReservationEmail (SNS Trigger)', () => {
  beforeEach(() => {
    dynamoMock.reset();
    sesMock.reset();
    process.env.POWERTOOLS_DEV = 'true';
    process.env.DRIVERS_TABLE = 'Drivers';
    process.env.SES_FROM_ADDRESS = 'noreply@parkpro.local';
  });

  const createSNSRecord = (eventType, detail) => ({
    Sns: {
      Message: JSON.stringify({
        'detail-type': eventType,
        detail: detail
      })
    }
  });

  test('sends email for ReservationCreated event', async () => {
    dynamoMock.on(GetItemCommand).resolves({
      Item: {
        driverId: { S: 'driver-123' },
        email: { S: 'test@example.com' }
      }
    });
    sesMock.on(SendEmailCommand).resolves({});

    const event = {
      Records: [createSNSRecord('ReservationCreated', {
        driverId: 'driver-123',
        reservationId: 'res-001',
        lotId: 'lot-A',
        spotId: 'spot-5',
        durationMinutes: 60,
        endsAt: '2026-04-03T14:00:00Z'
      })]
    };

    await handler(event);

    expect(sesMock.commandCalls(SendEmailCommand).length).toBe(1);
  });

  test('skips if driver email not found', async () => {
    dynamoMock.on(GetItemCommand).resolves({ Item: null });

    const event = {
      Records: [createSNSRecord('ReservationCreated', { driverId: 'driver-999' })]
    };

    await handler(event);

    expect(sesMock.commandCalls(SendEmailCommand).length).toBe(0);
  });

  test('handles multiple SNS records gracefully', async () => {
    dynamoMock.on(GetItemCommand).resolves({
      Item: { driverId: { S: 'driver-123' }, email: { S: 'test@example.com' } }
    });
    sesMock.on(SendEmailCommand).resolves({});

    const event = {
      Records: [
        createSNSRecord('ReservationCreated', { driverId: 'driver-123' }),
        createSNSRecord('ReservationExpired', { driverId: 'driver-123' })
      ]
    };

    await handler(event);

    expect(sesMock.commandCalls(SendEmailCommand).length).toBe(2);
  });

  test('continues processing if one record fails', async () => {
    dynamoMock.on(GetItemCommand)
      .resolvesOnce({ Item: null })                    // first record fails
      .resolvesOnce({ Item: { email: { S: 'ok@example.com' } } });

    sesMock.on(SendEmailCommand).resolves({});

    const event = {
      Records: [
        createSNSRecord('ReservationCreated', { driverId: 'bad' }),
        createSNSRecord('ReservationCreated', { driverId: 'good' })
      ]
    };

    await handler(event);   // should not throw

    expect(sesMock.commandCalls(SendEmailCommand).length).toBe(1);
  });
});