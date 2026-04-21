import Stripe from 'stripe';
import { Logger } from '@aws-lambda-powertools/logger';

const logger = new Logger({ serviceName: 'CreatePaymentIntent' });

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  'Access-Control-Allow-Methods': 'OPTIONS,POST,GET',
  'Access-Control-Allow-Credentials': 'true'
};

// Core business logic...
export async function createPaymentIntent(stripeClient, body, userId = 'anonymous') {
  const amount = Number(body?.amount);
  if (!amount || isNaN(amount) || amount <= 0) {
    throw new Error(`Valid amount is required. Received: ${body?.amount}`);
  }

  const paymentIntent = await stripeClient.paymentIntents.create({
    amount: Math.round(amount),           // Stripe wants integer cents
    currency: 'cad',
    automatic_payment_methods: { enabled: true },
    metadata: {
      lotId: body.lotId,
      spotId: body.spotId,
      userId: userId,
    },
  });

  return { clientSecret: paymentIntent.client_secret };
}

// Thin handler...
export const handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: corsHeaders,
      body: ''
    };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const userId = event.requestContext?.authorizer?.claims?.sub || 'anonymous';

    // Create Stripe client only at runtime....
    const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

    const result = await createPaymentIntent(stripe, body, userId);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      },
      body: JSON.stringify(result)
    };
  } catch (error) {
    logger.error('Payment intent creation failed', { error: error.message });
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      },
      body: JSON.stringify({ error: error.message || 'Internal server error' })
    };
  }
};