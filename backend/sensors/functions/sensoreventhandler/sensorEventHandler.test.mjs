import { jest } from '@jest/globals';

jest.mock('@aws-lambda-powertools/logger', () => {
  const mockLogger = {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  };
  return {
    Logger: jest.fn(() => mockLogger),
  };
}, { virtual: true });

// Silence any raw console methods that might still leak...
global.console.error = jest.fn();
global.console.warn = jest.fn();
global.console.log = jest.fn();

import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { EventBridgeClient } from '@aws-sdk/client-eventbridge';
import { UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { PutEventsCommand } from '@aws-sdk/client-eventbridge';

import { handler, handleSensorEvent } from './index.mjs'; 

// Create mocks once
const ddbMock = mockClient(DynamoDBDocumentClient);
const ebMock = mockClient(EventBridgeClient);

describe('SensorEventHandler - Core Functionality', () => {
  beforeEach(() => {
    ddbMock.reset();
    ebMock.reset();
  });

  //  BUSINESS LOGIC TESTS...
  describe('handleSensorEvent (pure business logic)', () => {
    const mockRepo = {
      updateStatusIfChanged: jest.fn(),
    };
    const mockPublisher = {
      publishSpotUpdated: jest.fn().mockResolvedValue(undefined),
    };

    test('succeeds with valid input and status change → updates DB and publishes event', async () => {
      mockRepo.updateStatusIfChanged.mockResolvedValue({
        updated: true,
        previousStatus: 'available',
      });

      const body = {
        sensorId: 'sensor-001',
        lotId: 'lot-A',
        spotId: 'spot-123',
        status: 'occupied',
        timestamp: '2026-04-01T14:00:00Z',
      };

      const result = await handleSensorEvent(body, mockRepo, mockPublisher);

      expect(result).toEqual({
        message: 'Sensor event accepted',
        sensorId: 'sensor-001',
        spotId: 'spot-123',
        status: 'occupied',
      });

      expect(mockRepo.updateStatusIfChanged).toHaveBeenCalledWith(
        'spot-123',
        'occupied',
        '2026-04-01T14:00:00Z'
      );
      expect(mockPublisher.publishSpotUpdated).toHaveBeenCalledWith(
        expect.objectContaining({
          spotId: 'spot-123',
          status: 'occupied',
          previousStatus: 'available',
        })
      );
    });

    test('does NOT publish event when status is unchanged (ConditionalCheckFailed)', async () => {
      mockRepo.updateStatusIfChanged.mockResolvedValue({ updated: false });

      const body = {
        sensorId: 'sensor-001',
        lotId: 'lot-A',
        spotId: 'spot-123',
        status: 'occupied',
        timestamp: '2026-04-01T14:00:00Z',
      };

      await handleSensorEvent(body, mockRepo, mockPublisher);

      expect(mockPublisher.publishSpotUpdated).not.toHaveBeenCalled();
    });

    test('throws on missing required fields', async () => {
      const body = { sensorId: 'sensor-001', spotId: 'spot-123' }; // missing lotId, status, timestamp

      await expect(handleSensorEvent(body, mockRepo, mockPublisher))
        .rejects.toThrow(/Missing required fields: lotId, status, timestamp/);
    });

    test('throws on invalid status', async () => {
      const body = {
        sensorId: 's1', lotId: 'l1', spotId: 'sp1', status: 'broken', timestamp: 'now',
      };

      await expect(handleSensorEvent(body, mockRepo, mockPublisher))
        .rejects.toThrow(/Invalid status: broken/);
    });
  });

  // FULL HANDLER TESTS...
  describe('handler (AWS Lambda entrypoint)', () => {
    test('returns 200 for valid sensor event (API Gateway format)', async () => {
      // Mock successful DynamoDB update
      ddbMock.on(UpdateCommand).resolves({
        Attributes: { status: 'available' },
      });
      ebMock.on(PutEventsCommand).resolves({});

      const mockEvent = {
        body: JSON.stringify({
          sensorId: 'sensor-001',
          lotId: 'lot-A',
          spotId: 'spot-123',
          status: 'occupied',
          timestamp: '2026-04-01T14:00:00Z',
        }),
        requestContext: {
          requestId: 'req-123',
          http: { sourceIp: '192.0.2.1' },
          // optional client cert
        },
      };

      const response = await handler(mockEvent);

      expect(response.statusCode).toBe(200);
      expect(JSON.parse(response.body)).toEqual({
        message: 'Sensor event accepted',
        sensorId: 'sensor-001',
        spotId: 'spot-123',
        status: 'occupied',
      });
    });

    test('returns 400 for validation errors', async () => {
      const mockEvent = {
        body: JSON.stringify({ spotId: 'spot-123' }), // missing fields
      };

      const response = await handler(mockEvent);

      expect(response.statusCode).toBe(400);
      expect(JSON.parse(response.body).error).toContain('Missing required fields');
    });

    test('returns 500 for unexpected errors', async () => {
      // Force a real error by making repo throw error...
      ddbMock.on(UpdateCommand).rejects(new Error('Unexpected DynamoDB failure'));

      const mockEvent = {
        body: JSON.stringify({
          sensorId: 's1', lotId: 'l1', spotId: 'sp1', status: 'occupied', timestamp: 'now',
        }),
      };

      const response = await handler(mockEvent);

      expect(response.statusCode).toBe(500);
      expect(JSON.parse(response.body).error).toBe('Internal server error');
    });
  });
});