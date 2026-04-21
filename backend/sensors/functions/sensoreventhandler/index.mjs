import { Logger } from '@aws-lambda-powertools/logger';
const logger = new Logger({ serviceName: 'SensorEventHandler' });

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { EventBridgeClient } from '@aws-sdk/client-eventbridge';
import { UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { PutEventsCommand } from '@aws-sdk/client-eventbridge';

const ddbClient = new DynamoDBClient({});
const ddbDocClient = DynamoDBDocumentClient.from(ddbClient);
const ebClient = new EventBridgeClient({});

const SPOTS_TABLE = 'ParkingSpots';
const EVENT_BUS_NAME = 'ParkProEventBus';

// Ports 
class ParkingSpotRepository {
  /**
   * @returns {Promise<{ updated: boolean, previousStatus?: string }>}
   */
  async updateStatusIfChanged(spotId, newStatus, timestamp) {
    throw new Error('Not implemented');
  }
}

class EventPublisher {
  /**
   * @param {object} detail
   */
  async publishSpotUpdated(detail) {
    throw new Error('Not implemented');
  }
}

// Adapters (concrete implementations)

class DynamoParkingSpotRepository extends ParkingSpotRepository {
  constructor(docClient) {
    super();
    this.client = docClient;
  }

  async updateStatusIfChanged(spotId, newStatus, timestamp) {
    const params = {
      TableName: SPOTS_TABLE,
      Key: { spotId },
      UpdateExpression: 'SET #status = :newStatus, #lastUpdated = :ts',
      ConditionExpression: '#status <> :newStatus',
      ExpressionAttributeNames: { '#status': 'status', '#lastUpdated': 'lastUpdated' },
      ExpressionAttributeValues: { ':newStatus': newStatus, ':ts': timestamp },
      ReturnValues: 'UPDATED_OLD',
    };

    try {
      const result = await this.client.send(new UpdateCommand(params));
      return {
        updated: true,
        previousStatus: result.Attributes?.status || 'unknown',
      };
    } catch (err) {
      if (err.name === 'ConditionalCheckFailedException') {
        return { updated: false };
      }
      logger.error('DynamoDB update failed', { error: err.message, spotId });
      throw err;
    }
  }
}

class EventBridgePublisher extends EventPublisher {
  constructor(ebClient) {
    super();
    this.client = ebClient;
  }

  async publishSpotUpdated(detail) {
    const params = {
      Entries: [
        {
          Source: 'online.team10parking.sensors',
          DetailType: 'ParkingSpotUpdated',
          Detail: JSON.stringify(detail),
          EventBusName: EVENT_BUS_NAME,
        },
      ],
    };

    try {
      await this.client.send(new PutEventsCommand(params));
      logger.info('Published ParkingSpotUpdated event', { spotId: detail.spotId, status: detail.status });
    } catch (err) {
      logger.error('Failed to publish to EventBridge', { error: err.message, spotId: detail.spotId });
      // Note: we do NOT throw here
    }
  }
}

// Use-case / business logic (testable in isolation)
export async function handleSensorEvent(body, repo, publisher) {
  const requiredFields = ['sensorId', 'lotId', 'spotId', 'status', 'timestamp'];
  const missing = requiredFields.filter(field => !(field in body));
  if (missing.length > 0) {
    throw new Error(`Missing required fields: ${missing.join(', ')}`);
  }

  const { sensorId, lotId, spotId, status, timestamp } = body;

  if (!['occupied', 'available'].includes(status)) {
    throw new Error(`Invalid status: ${status}. Must be 'occupied' or 'available'`);
  }

  const updateResult = await repo.updateStatusIfChanged(spotId, status, timestamp);

  if (updateResult.updated) {
    const eventDetail = {
      sensorId,
      lotId,
      spotId,
      status,
      timestamp,
      previousStatus: updateResult.previousStatus,
      updatedAt: timestamp,
    };
    await publisher.publishSpotUpdated(eventDetail);
  }

  return {
    message: 'Sensor event accepted',
    sensorId,
    spotId,
    status,
  };
}

// Lambda handler (thin adapter for AWS runtime)

const repo = new DynamoParkingSpotRepository(ddbDocClient);
const publisher = new EventBridgePublisher(ebClient);

export const handler = async (event) => {
  logger.info('Received sensor event request');

  try {
    if (!event.body) {
      throw new Error('No body in request');
    }

    const body = JSON.parse(event.body);

    // Optional: mTLS client cert logging (unchanged)
    const clientCert = event.requestContext?.authentication?.clientCert ||
                       event.requestContext?.identity?.clientCert;
    if (clientCert) {
      logger.info({ message: 'Client certificate validated', subjectDN: clientCert.subjectDN });
    } else {
      logger.warn('No client certificate present');
    }

    const requestId = event.requestContext?.requestId || 'unknown';
    const sourceIp = event.requestContext?.http?.sourceIp || 'unknown';
    logger.info({ message: 'Valid sensor event', requestId, sourceIp });

    const responseData = await handleSensorEvent(body, repo, publisher);

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(responseData),
    };
  } catch (error) {
    if (error.message.includes('Missing') || error.message.includes('Invalid')) {
      logger.warn('Validation error', { error: error.message });
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: error.message }),
      };
    }

    logger.error('Unexpected error', { error: error.message, stack: error.stack });
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Internal server error' }),
    };
  }
};