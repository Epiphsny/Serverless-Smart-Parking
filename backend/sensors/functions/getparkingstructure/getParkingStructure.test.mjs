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
import { DynamoDBDocumentClient, ScanCommand } from '@aws-sdk/lib-dynamodb';

import { handler, getParkingStructure } from './index.mjs';

const ddbMock = mockClient(DynamoDBDocumentClient);

describe('GetParkingStructure Lambda', () => {
  beforeEach(() => {
    ddbMock.reset();
  });

  describe('getParkingStructure (core logic)', () => {
    test('returns sorted lots and spots grouped by lot', async () => {
      ddbMock.on(ScanCommand).resolves({
        Items: [
          { lotId: 'LotB', spotId: 'B-02' },
          { lotId: 'LotA', spotId: 'A-01' },
          { lotId: 'LotA', spotId: 'A-03' },
          { lotId: 'LotB', spotId: 'B-01' },
        ]
      });

      const result = await getParkingStructure(ddbMock);

      expect(result).toEqual({
        lots: ['LotA', 'LotB'],
        spots: {
          LotA: ['A-01', 'A-03'],
          LotB: ['B-01', 'B-02']
        }
      });
    });

    test('handles pagination (multiple Scan calls)', async () => {
      ddbMock
        .on(ScanCommand)
        .resolvesOnce({ Items: [{ lotId: 'LotA', spotId: 'A-01' }], LastEvaluatedKey: { pk: '1' } })
        .resolvesOnce({ Items: [{ lotId: 'LotB', spotId: 'B-01' }] });

      const result = await getParkingStructure(ddbMock);

      expect(result.lots).toEqual(['LotA', 'LotB']);
      expect(ddbMock.commandCalls(ScanCommand).length).toBe(2);
    });

    test('returns empty structure when no items', async () => {
      ddbMock.on(ScanCommand).resolves({ Items: [] });

      const result = await getParkingStructure(ddbMock);
      expect(result).toEqual({ lots: [], spots: {} });
    });
  });

  describe('handler', () => {
    test('returns 200 with correct data', async () => {
      ddbMock.on(ScanCommand).resolves({ Items: [] });

      const response = await handler({});

      expect(response.statusCode).toBe(200);
      expect(JSON.parse(response.body)).toEqual({
        lots: [],
        spots: {}
      });
    });

    test('returns 500 on error', async () => {
      ddbMock.on(ScanCommand).rejects(new Error('DynamoDB failure'));

      const response = await handler({});

      expect(response.statusCode).toBe(500);
      expect(JSON.parse(response.body).error).toBe('Failed to fetch parking structure');
    });
  });
});