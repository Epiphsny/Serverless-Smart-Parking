import { Logger } from '@aws-lambda-powertools/logger';

const logger = new Logger({ serviceName: 'GetReservations' });

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env.TABLE_NAME || 'Reservations';

export const handler = async (event) => {
  logger.info('Received request to fetch reservations');

  try {
    const driverId = event.queryStringParameters?.driver_id || event.queryStringParameters?.driverId;

    if (!driverId) {
      logger.warn('Missing required parameter: driver_id');
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ error: 'Missing required parameter: driver_id or driverId' }),
      };
    }

    logger.info({ message: 'Fetching reservations', driverId });

    const reservations = [];
    let exclusiveStartKey = undefined;

    do {
      const params = {
        TableName: TABLE_NAME,
        FilterExpression: 'driverId = :driverId',
        ExpressionAttributeValues: {
          ':driverId': driverId,
        },
        ExclusiveStartKey: exclusiveStartKey,
      };

      const command = new ScanCommand(params);
      const response = await docClient.send(command);

      if (response.Items && response.Items.length > 0) {
        reservations.push(...response.Items);
      }

      exclusiveStartKey = response.LastEvaluatedKey;
    } while (exclusiveStartKey);

    logger.info({
      message: 'Successfully fetched reservations',
      driverId,
      count: reservations.length,
    });

    // Sort reservations by reservationId for consistency
    if (reservations.length > 0) {
      reservations.sort((a, b) => a.reservationId.localeCompare(b.reservationId));
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({
        driverId,
        count: reservations.length,
        reservations,
      }),
    };
  } catch (error) {
    logger.error('Error fetching reservations', {
      error: error.message,
      stack: error.stack,
    });

    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ error: 'Failed to fetch reservations' }),
    };
  }
};
