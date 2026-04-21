import AWS from "aws-sdk";

const dynamo = new AWS.DynamoDB.DocumentClient();
const TABLE_NAME = process.env.SAVED_LOTS_TABLE;

export const handler = async (event) => {
  try {
    if (event.httpMethod === "GET") {
      const userId = event.queryStringParameters?.userId;
      if (!userId) {
        return { statusCode: 400, body: JSON.stringify({ error: "Missing userId" }) };
      }

      const result = await dynamo.query({
        TableName: TABLE_NAME,
        KeyConditionExpression: "userId = :uid",
        ExpressionAttributeValues: { ":uid": userId },
      }).promise();

      return {
        statusCode: 200,
        headers: { "Access-Control-Allow-Origin": "*" },
        body: JSON.stringify(result.Items),
      };
    }

    if (event.httpMethod === "POST") {
      const { userId, lotId } = JSON.parse(event.body || "{}");
      if (!userId || !lotId) {
        return { statusCode: 400, body: JSON.stringify({ error: "Missing userId or lotId" }) };
      }

      await dynamo.put({
        TableName: TABLE_NAME,
        Item: { userId, lotId },
        ConditionExpression: "attribute_not_exists(lotId)",
      }).promise();

      return {
        statusCode: 200,
        headers: { "Access-Control-Allow-Origin": "*" },
        body: JSON.stringify({ success: true }),
      };
    }

    if (event.httpMethod === "DELETE") {
      const { userId, lotId } = JSON.parse(event.body || "{}");
      if (!userId || !lotId) {
        return { statusCode: 400, body: JSON.stringify({ error: "Missing userId or lotId" }) };
      }

      await dynamo.delete({
        TableName: TABLE_NAME,
        Key: { userId, lotId },
      }).promise();

      return {
        statusCode: 200,
        headers: { "Access-Control-Allow-Origin": "*" },
        body: JSON.stringify({ success: true }),
      };
    }

    return {
      statusCode: 405,
      headers: { "Access-Control-Allow-Origin": "*" },
      body: "Method Not Allowed",
    };
  } catch (err) {
    console.error("Lambda error:", err);
    return {
      statusCode: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify({ error: err.message }),
    };
  }
};