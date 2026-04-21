import { Logger } from '@aws-lambda-powertools/logger';
import { DynamoDBClient, PutItemCommand } from '@aws-sdk/client-dynamodb';

const logger = new Logger({ serviceName: 'PostConfirmation' });
const client = new DynamoDBClient({});

const DRIVERS_TABLE = process.env.DRIVERS_TABLE || 'Drivers';

/**
 * Cognito Post-Confirmation trigger.
 * Fires after a user confirms their account (email verification).
 * Creates a corresponding record in the Drivers DynamoDB table.
 *
 * The event MUST be returned unchanged — Cognito requires it.
 */
export const handler = async (event) => {
  const attrs = event.request?.userAttributes ?? {};
  const driverId = attrs.sub;

  logger.info({ message: 'PostConfirmation triggered', triggerSource: event.triggerSource, driverId });

  if (!driverId) {
    logger.error('No sub attribute found — cannot create driver record');
    return event;
  }

  try {
    await client.send(
      new PutItemCommand({
        TableName: DRIVERS_TABLE,
        // Silently skip if the record was already created (e.g. re-confirmation)
        ConditionExpression: 'attribute_not_exists(driverId)',
        Item: {
          driverId:  { S: driverId },
          email:     { S: attrs.email      || '' },
          firstName: { S: attrs.given_name  || '' },
          lastName:  { S: attrs.family_name || '' },
          createdAt: { S: new Date().toISOString() },
        },
      })
    );

    logger.info({ message: 'Driver record created', driverId });
  } catch (err) {
    if (err.name === 'ConditionalCheckFailedException') {
      logger.info({ message: 'Driver record already exists, skipping', driverId });
    } else {
      logger.error({ message: 'Failed to create driver record', error: err.message });
      // Re-throw so Cognito sees the failure and can surface it to the user
      throw err;
    }
  }

  return event;
};
