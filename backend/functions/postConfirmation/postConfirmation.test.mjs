import { jest } from '@jest/globals';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBClient, PutItemCommand } from '@aws-sdk/client-dynamodb';

import { handler } from './index.mjs';

const ddbMock = mockClient(DynamoDBClient);

describe('PostConfirmation (Cognito Trigger)', () => {
  beforeEach(() => {
    ddbMock.reset();
    process.env.POWERTOOLS_DEV = 'true';
  });

  const baseEvent = {
    triggerSource: 'PostConfirmation_ConfirmSignUp',
    request: {
      userAttributes: {
        sub: 'user-uuid-12345',
        email: 'test@example.com',
        given_name: 'John',
        family_name: 'Doe'
      }
    }
  };

  test('creates driver record and returns original event', async () => {
    ddbMock.on(PutItemCommand).resolves({});

    const response = await handler(baseEvent);

    expect(response).toBe(baseEvent); // Must return original event for Cognito...

    // At least one PutItemCommand was attempted...
    expect(ddbMock.commandCalls(PutItemCommand).length).toBeGreaterThan(0);
  });

  test('silently skips if record already exists', async () => {
    ddbMock.on(PutItemCommand).rejects({ name: 'ConditionalCheckFailedException' });

    const response = await handler(baseEvent);

    expect(response).toBe(baseEvent); // Still must return the event
    expect(ddbMock.commandCalls(PutItemCommand).length).toBeGreaterThan(0);
  });

  test('re-throws unexpected errors', async () => {
    ddbMock.on(PutItemCommand).rejects(new Error('DynamoDB service error'));

    await expect(handler(baseEvent)).rejects.toThrow('DynamoDB service error');
  });

  test('returns original event when no sub is present', async () => {
    const eventWithoutSub = {
      ...baseEvent,
      request: { userAttributes: { email: 'test@example.com' } }
    };

    const response = await handler(eventWithoutSub);
    expect(response).toBe(eventWithoutSub);
  });
});