import { Logger } from '@aws-lambda-powertools/logger';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, DeleteCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
import { SchedulerClient, DeleteScheduleCommand } from '@aws-sdk/client-scheduler';

const logger = new Logger({ serviceName: 'ExpireReservation' });
const dynamoClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dynamoClient);
const eventBridgeClient = new EventBridgeClient({});
const schedulerClient = new SchedulerClient({});

const RESERVATIONS_TABLE = process.env.RESERVATIONS_TABLE || 'Reservations';
const PARKING_SPOTS_TABLE = process.env.PARKING_SPOTS_TABLE || 'ParkingSpots';
const EVENT_BUS_NAME = process.env.EVENT_BUS_NAME || 'ParkProEventBus';

export const handler = async (event) => {
  const { reservationId, driverId, lotId, spotId, endsAt, scheduleName } = event;

  logger.info({ message: 'Expiring reservation', reservationId });

  // Delete the reservation from DynamoDB
  try {
    await docClient.send(new DeleteCommand({
      TableName: RESERVATIONS_TABLE,
      Key: { reservationId },
    }));
    logger.info({ message: 'Reservation deleted', reservationId });
  } catch (err) {
    logger.error({ message: 'Failed to delete reservation', reservationId, error: err.message });
    throw err;
  }

  // Update parking spot status to available
  try {
    await docClient.send(new UpdateCommand({
      TableName: PARKING_SPOTS_TABLE,
      Key: { spotId },
      UpdateExpression: 'SET #status = :status',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: { ':status': 'available' },
    }));
    logger.info({ message: 'Spot status updated to available', spotId });
  } catch (err) {
    logger.error({ message: 'Failed to update spot status', spotId, error: err.message });
  }

  // Publish ReservationExpired event
  try {
    await eventBridgeClient.send(new PutEventsCommand({
      Entries: [{
        EventBusName: EVENT_BUS_NAME,
        Source: 'parkpro.reservations',
        DetailType: 'ReservationExpired',
        Detail: JSON.stringify({ reservationId, driverId, lotId, spotId, endsAt }),
      }],
    }));
    logger.info({ message: 'ReservationExpired event published', reservationId });
  } catch (err) {
    logger.error({ message: 'Failed to publish event', reservationId, error: err.message });
  }

  // Clean up the schedule that triggered this
  if (scheduleName) {
    try {
      await schedulerClient.send(new DeleteScheduleCommand({ Name: scheduleName }));
      logger.info({ message: 'Schedule cleaned up', scheduleName });
    } catch (err) {
      logger.warn({ message: 'Failed to delete schedule (may already be gone)', scheduleName, error: err.message });
    }
  }
};
