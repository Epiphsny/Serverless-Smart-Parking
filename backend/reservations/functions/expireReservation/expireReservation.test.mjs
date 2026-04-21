import { jest } from '@jest/globals';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBDocumentClient, DeleteCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
import { SchedulerClient, DeleteScheduleCommand } from '@aws-sdk/client-scheduler';

import { handler } from './index.mjs';

const ddbMock = mockClient(DynamoDBDocumentClient);
const ebMock = mockClient(EventBridgeClient);
const schedulerMock = mockClient(SchedulerClient);

describe('ExpireReservation Lambda', () => {
  beforeEach(() => {
    ddbMock.reset();
    ebMock.reset();
    schedulerMock.reset();
    process.env.POWERTOOLS_DEV = 'true';
  });

  const baseEvent = {
    reservationId: 'res-001',
    driverId: 'driver-123',
    lotId: 'lot-A',
    spotId: 'spot-456',
    endsAt: '2026-04-03T14:00:00Z',
    scheduleName: 'expire-reservation-res-001'
  };

  test('expires reservation successfully (full flow)', async () => {
    ddbMock.on(DeleteCommand).resolves({});
    ddbMock.on(UpdateCommand).resolves({});
    ebMock.on(PutEventsCommand).resolves({});
    schedulerMock.on(DeleteScheduleCommand).resolves({});

    await handler(baseEvent);

    expect(ddbMock.commandCalls(DeleteCommand).length).toBe(1);
    expect(ddbMock.commandCalls(UpdateCommand).length).toBe(1);
    expect(ebMock.commandCalls(PutEventsCommand).length).toBe(1);
    expect(schedulerMock.commandCalls(DeleteScheduleCommand).length).toBe(1);
  });

  test('throws when reservation delete fails', async () => {
    ddbMock.on(DeleteCommand).rejects(new Error('DynamoDB failure'));

    await expect(handler(baseEvent)).rejects.toThrow('DynamoDB failure');

    // Should not proceed to update spot or publish event...
    expect(ddbMock.commandCalls(UpdateCommand).length).toBe(0);
    expect(ebMock.commandCalls(PutEventsCommand).length).toBe(0);
  });

  test('continues if spot status update fails', async () => {
    ddbMock.on(DeleteCommand).resolves({});
    ddbMock.on(UpdateCommand).rejects(new Error('Update failed'));
    ebMock.on(PutEventsCommand).resolves({});
    schedulerMock.on(DeleteScheduleCommand).resolves({});

    await handler(baseEvent);  // should not throw

    // Still publishes event and cleans up schedule...
    expect(ebMock.commandCalls(PutEventsCommand).length).toBe(1);
    expect(schedulerMock.commandCalls(DeleteScheduleCommand).length).toBe(1);
  });

  test('continues if event publishing fails', async () => {
    ddbMock.on(DeleteCommand).resolves({});
    ddbMock.on(UpdateCommand).resolves({});
    ebMock.on(PutEventsCommand).rejects(new Error('EventBridge failure'));
    schedulerMock.on(DeleteScheduleCommand).resolves({});

    await handler(baseEvent);  // should not throw

    // Still cleans up schedule...
    expect(schedulerMock.commandCalls(DeleteScheduleCommand).length).toBe(1);
  });

  test('skips schedule cleanup when scheduleName is not provided', async () => {
    ddbMock.on(DeleteCommand).resolves({});
    ddbMock.on(UpdateCommand).resolves({});
    ebMock.on(PutEventsCommand).resolves({});

    const eventWithoutSchedule = { ...baseEvent };
    delete eventWithoutSchedule.scheduleName;

    await handler(eventWithoutSchedule);

    expect(schedulerMock.commandCalls(DeleteScheduleCommand).length).toBe(0);
  });

  test('continues if schedule cleanup fails', async () => {
    ddbMock.on(DeleteCommand).resolves({});
    ddbMock.on(UpdateCommand).resolves({});
    ebMock.on(PutEventsCommand).resolves({});
    schedulerMock.on(DeleteScheduleCommand).rejects(new Error('Schedule not found'));

    await handler(baseEvent);  // should not throw
  });
});