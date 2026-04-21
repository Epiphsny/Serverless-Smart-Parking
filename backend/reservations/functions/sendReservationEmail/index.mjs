import { Logger } from '@aws-lambda-powertools/logger';
import { DynamoDBClient, GetItemCommand } from '@aws-sdk/client-dynamodb';
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import { unmarshall } from '@aws-sdk/util-dynamodb';

const logger = new Logger({ serviceName: 'SendReservationEmail' });
const dynamoClient = new DynamoDBClient({});
const sesClient = new SESv2Client({});

const DRIVERS_TABLE = process.env.DRIVERS_TABLE || 'Drivers';
const SES_FROM_ADDRESS = process.env.SES_FROM_ADDRESS || 'noreply@parkpro.local';

async function getDriverEmail(driverId) {
  try {
    const response = await dynamoClient.send(
      new GetItemCommand({
        TableName: DRIVERS_TABLE,
        Key: { driverId: { S: driverId } },
      })
    );

    if (!response.Item) {
      logger.warn({ message: 'Driver not found', driverId });
      return null;
    }

    const driver = unmarshall(response.Item);
    return driver.email;
  } catch (err) {
    logger.error({ message: 'Failed to fetch driver email', driverId, error: err.message });
    throw err;
  }
}

function composeEmail(eventType, detail) {
  const { driverId, reservationId, lotId, spotId, durationMinutes, endsAt } = detail;

  let subject, body;

  switch (eventType) {
    case 'ReservationCreated':
      subject = 'Your ParkPro reservation is confirmed';
      body = `Your reservation has been confirmed!

Reservation ID: ${reservationId}
Lot ID: ${lotId}
Spot ID: ${spotId}
Duration: ${durationMinutes} minutes
Ends at: ${new Date(endsAt).toLocaleString()}

Thank you for using ParkPro!`;
      break;

    case 'ReservationUpdated':
      subject = 'Your ParkPro reservation has been updated';
      body = `Your reservation has been updated!

Reservation ID: ${reservationId}
New Duration: ${durationMinutes} minutes
New End Time: ${new Date(endsAt).toLocaleString()}

Thank you for using ParkPro!`;
      break;

    case 'ReservationDeleted':
      subject = 'Your ParkPro reservation has been cancelled';
      body = `Your reservation has been cancelled.

Reservation ID: ${reservationId}
Lot ID: ${lotId}
Spot ID: ${spotId}

We hope to see you again soon!`;
      break;

    case 'ReservationExpired':
      subject = 'Your ParkPro reservation has expired';
      body = `Your parking reservation has expired and the spot is now available.

Reservation ID: ${reservationId}
Lot ID: ${lotId}
Spot ID: ${spotId}
Expired at: ${new Date(endsAt).toLocaleString()}

Thank you for using ParkPro!`;
      break;

    default:
      logger.warn({ message: 'Unknown event type', eventType });
      return null;
  }

  return { subject, body };
}

async function sendEmail(toAddress, subject, body) {
  try {
    await sesClient.send(
      new SendEmailCommand({
        FromEmailAddress: SES_FROM_ADDRESS,
        Destination: { ToAddresses: [toAddress] },
        Content: {
          Simple: {
            Subject: { Data: subject },
            Body: { Text: { Data: body } },
          },
        },
      })
    );

    logger.info({ message: 'Email sent successfully', toAddress, subject });
  } catch (err) {
    logger.error({ message: 'Failed to send email', toAddress, subject, error: err.message });
    throw err;
  }
}

export const handler = async (event) => {
  logger.info({ message: 'Processing SNS records', recordCount: event.Records?.length });

  for (const record of event.Records) {
    try {
      // SNS message contains the EventBridge event as a JSON string
      const snsMessage = JSON.parse(record.Sns.Message);
      const eventType = snsMessage['detail-type'];
      const detail = snsMessage.detail;

      if (!eventType || !detail) {
        logger.warn({ message: 'Invalid SNS message format', message: record.Sns.Message });
        continue;
      }

      logger.info({ message: 'Processing event', eventType, driverId: detail.driverId });

      // Get driver email from DynamoDB
      const email = await getDriverEmail(detail.driverId);
      if (!email) {
        logger.warn({ message: 'Cannot send email, driver email not found', driverId: detail.driverId });
        continue;
      }

      // Compose email
      const emailContent = composeEmail(eventType, detail);
      if (!emailContent) {
        continue;
      }

      // Send email
      await sendEmail(email, emailContent.subject, emailContent.body);
    } catch (err) {
      logger.error({ message: 'Error processing SNS record', error: err.message });
      // Don't re-throw to allow processing other records
    }
  }
};
