import { Logger } from '@aws-lambda-powertools/logger';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
import { SchedulerClient, CreateScheduleCommand } from '@aws-sdk/client-scheduler';

const logger = new Logger({ serviceName: 'CreateReservation' });
const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);
const eventBridgeClient = new EventBridgeClient({});
const schedulerClient = new SchedulerClient({});

const RESERVATIONS_TABLE = process.env.RESERVATIONS_TABLE || 'Reservations';
const SPOTS_TABLE = process.env.SPOTS_TABLE || 'ParkingSpots';
const EVENT_BUS_NAME = process.env.EVENT_BUS_NAME || 'ParkProEventBus';
const EXPIRE_FUNCTION_ARN = process.env.EXPIRE_FUNCTION_ARN;
const SCHEDULER_ROLE_ARN = process.env.SCHEDULER_ROLE_ARN;

const CORS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
};

export const handler = async (event) => {
  if (event.requestContext?.http?.method === 'OPTIONS') {
    return { statusCode: 200, headers: CORS, body: '' };
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: 'Invalid JSON body' }) };
  }

  const { driverId, lotId, spotId, durationMinutes } = body;

  if (!driverId || !lotId || !spotId || !durationMinutes) {
    return {
      statusCode: 400,
      headers: CORS,
      body: JSON.stringify({ error: 'Missing required fields: driverId, lotId, spotId, durationMinutes' }),
    };
  }

  logger.info({ message: 'Creating reservation', driverId, lotId, spotId });

  // Atomically claim the spot — fails if it is not currently available
  try {
    await docClient.send(
      new UpdateCommand({
        TableName: SPOTS_TABLE,
        Key: { spotId },
        UpdateExpression: 'SET #s = :reserved, lastUpdated = :ts',
        ConditionExpression: '#s = :available',
        ExpressionAttributeNames: { '#s': 'status' },
        ExpressionAttributeValues: {
          ':reserved': 'reserved',
          ':available': 'available',
          ':ts': Date.now(),
        },
      })
    );
  } catch (err) {
    if (err.name === 'ConditionalCheckFailedException') {
      return {
        statusCode: 409,
        headers: CORS,
        body: JSON.stringify({ error: 'Spot is no longer available' }),
      };
    }
    throw err;
  }

  // Write the reservation record
  const reservationId = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const endsAtEpoch = Math.floor((Date.now() + durationMinutes * 60 * 1000) / 1000);
  const endsAt = new Date(endsAtEpoch * 1000).toISOString();

  await docClient.send(
    new PutCommand({
      TableName: RESERVATIONS_TABLE,
      Item: { reservationId, driverId, lotId, spotId, status: 'active', createdAt, endsAt: endsAtEpoch, durationMinutes },
    })
  );

  logger.info({ message: 'Reservation created', reservationId, endsAt });

  // Publish ReservationCreated event
  try {
    await eventBridgeClient.send(
      new PutEventsCommand({
        Entries: [
          {
            EventBusName: EVENT_BUS_NAME,
            Source: 'parkpro.reservations',
            DetailType: 'ReservationCreated',
            Detail: JSON.stringify({
              reservationId,
              driverId,
              lotId,
              spotId,
              createdAt,
              endsAt,
              durationMinutes,
            }),
          },
        ],
      })
    );
    logger.info({ message: 'ReservationCreated event published', reservationId });
  } catch (err) {
    logger.error({ message: 'Failed to publish event', reservationId, error: err.message });
  }

  // Schedule exact expiration via EventBridge Scheduler
  if (EXPIRE_FUNCTION_ARN && SCHEDULER_ROLE_ARN) {
    const scheduleName = `expire-reservation-${reservationId}`;
    try {
      await schedulerClient.send(new CreateScheduleCommand({
        Name: scheduleName,
        ScheduleExpression: `at(${endsAt.replace(/\.\d{3}Z$/, '')})`,
        ScheduleExpressionTimezone: 'UTC',
        FlexibleTimeWindow: { Mode: 'OFF' },
        Target: {
          Arn: EXPIRE_FUNCTION_ARN,
          RoleArn: SCHEDULER_ROLE_ARN,
          Input: JSON.stringify({ reservationId, driverId, lotId, spotId, endsAt, scheduleName }),
        },
        ActionAfterCompletion: 'DELETE',
      }));
      logger.info({ message: 'Expiration scheduled', reservationId, endsAt });
    } catch (err) {
      logger.error({ message: 'Failed to schedule expiration', reservationId, error: err.message });
    }
  }

  return {
    statusCode: 201,
    headers: CORS,
    body: JSON.stringify({ reservationId, driverId, lotId, spotId, status: 'active', createdAt, endsAt, durationMinutes }),
  };
};
