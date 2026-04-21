import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, ScanCommand } from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env.TABLE_NAME || "ParkingSpots"; // fall-back.

// Extract the core business logic. Abstracted away from the handler...
export async function getParkingStructure(docClientParam = docClient, tableName = TABLE_NAME) {
  const lots = new Set();
  const spotsByLot = {};
  let exclusiveStartKey = undefined;

  do {
    const params = {
      TableName: tableName,
      ExclusiveStartKey: exclusiveStartKey,
    };

    const response = await docClientParam.send(new ScanCommand(params));

    for (const item of response.Items || []) {
      const lotId = item.lotId;
      const spotId = item.spotId;
      if (!lotId || !spotId) continue;

      lots.add(lotId);
      if (!spotsByLot[lotId]) spotsByLot[lotId] = [];
      spotsByLot[lotId].push(spotId);
    }

    exclusiveStartKey = response.LastEvaluatedKey;
  } while (exclusiveStartKey);

  // Sort for deterministic output
  const sortedLots = [...lots].sort();
  for (const lot of sortedLots) {
    spotsByLot[lot].sort();
  }

  return {
    lots: sortedLots,
    spots: spotsByLot
  };
}

// Small handler for SAM...
export const handler = async (event) => {
  try {
    const data = await getParkingStructure();

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    };
  } catch (err) {
    console.error(err);
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: "Failed to fetch parking structure" })
    };
  }
};