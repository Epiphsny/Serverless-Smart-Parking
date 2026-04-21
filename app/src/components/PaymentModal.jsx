import React, { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { Auth } from 'aws-amplify';

// This is the public key provided for Stripe dev testing...
const stripePromise = loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY, {
  developerTools: {
    assistant: {
      enabled: false,     // Disable goofy floating dev tool.
    },
  },
});
// The current API endpoint for the AWS lambda that creates a Stripe payment intent using the secret key stored on the backend.
const ParkProPaymentAPI = process.env.REACT_APP_PAYMENT_API_URL;


const PaymentForm = ({ reservationPrice, onSuccess, onCancel, clientSecret }) => {

  const stripe = useStripe();
  const elements = useElements();
  const [errorMessage, setErrorMessage] = useState('');
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements || !clientSecret) return;

    setProcessing(true);
    setErrorMessage('');

    try {
      // Required integration step apparently...
      // element must be submitted before any call to confirmPayment is permitted.
      const { error: submitError } = await elements.submit();

      if (submitError) {
      // Handle validation errors (e.g., invalid card number, missing expiry)...
      setErrorMessage(submitError.message || 'Please check your payment details');
      setProcessing(false);
      return;
      }

      const { error } = await stripe.confirmPayment({
        elements,
        clientSecret,
        confirmParams: { return_url: window.location.href },
        redirect: 'if_required',
      });

      if (error) {
        setErrorMessage(error.message);
      } else {
        onSuccess();
      }
    } catch (err) {
      setErrorMessage('Payment processing failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <PaymentElement />
      {errorMessage && <div style={{ color: 'red', margin: '10px 0' }}>{errorMessage}</div>}
      <div style={{ marginTop: '20px', display: 'flex', gap: '12px' }}>
        <button
          type="submit"
          disabled={processing || !stripe || !elements}
          style={{ padding: '10px 20px', background: '#635bff', color: 'white', border: 'none', borderRadius: '4px' }}
        >
          {processing ? 'Processing...' : `Pay $${(reservationPrice || 3.00).toFixed(2)} & Reserve`}
        </button>
        <button type="button" onClick={onCancel} style={{ padding: '10px 20px' }}>
          Cancel
        </button>
      </div>
    </form>
  );
};

const PaymentModal = ({ isOpen, spotId, lotId, reservationPrice, onClose, onReservationSuccess }) => {  
  // All hooks must be at top level — before any returns or conditionals
  const [clientSecret, setClientSecret] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isOpen) return; // early exit from effect if modal is closed

    const fetchClientSecret = async () => {
      setLoading(true);
      setErrorMessage('');

      try { // Attempt to use AWS backend lambda to create payment intent. 
            // Also store reservation details in the metadata for the payment!
            // If we've messed up and a valid reservationPrice isn't provided, its free?
        const token = (await Auth.currentSession()).getIdToken().getJwtToken();
        const amountInCents = Math.round((reservationPrice || 0.00) * 100);

        const response = await fetch(ParkProPaymentAPI, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`, // Our Cognito User Pool authentication.
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: amountInCents,
            lotId,
            spotId,
          }),
        });

        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(data.error || `HTTP ${response.status}`);
        }

        const data = await response.json();
        if (!data.clientSecret) {
          throw new Error('No clientSecret returned'); // Something went wrong between AWS and Stripe.
        }

        setClientSecret(data.clientSecret); // We have the client secret to actually render the element...
      } catch (err) {
        setErrorMessage(err.message || 'Failed to prepare payment');
      } finally {
        setLoading(false); // Done loading...
      }
    };

    fetchClientSecret(); // actually call the backend API to signal payment intent and get a fresh clientSecret.

  }, [isOpen, spotId, lotId, reservationPrice]); // dependencies include isOpen

  if (!isOpen) return null;

  // This return checks to ensure we are done loading, and *we have a valid clientSecret*.  We can't load the Element without it.
  // It also defaults to $0.00 if for some reason there is no valid reservationPrice.
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <div style={{ background: 'white', padding: '24px', borderRadius: '12px', maxWidth: '420px', width: '90%' }}>
        <h2 style={{ marginTop: 0 }}>Complete Reservation</h2>
        <p>Amount: ${(reservationPrice || 0.00).toFixed(2)}</p>

        {loading ? (
          <div>Loading secure payment form...</div>
        ) : errorMessage ? (
          <div style={{ color: 'red', padding: '16px' }}>
            {errorMessage}
            <button onClick={onClose} style={{ marginLeft: '16px' }}>Close</button>
          </div>
        ) : !clientSecret ? (
          <div>Preparing payment configuration...</div>
        ) : ( // The following Elements block is the actual Strip dialogue..
          <Elements stripe={stripePromise} options={{ clientSecret }}> 
            <PaymentForm
              reservationPrice={reservationPrice}
              onSuccess={onReservationSuccess}
              onCancel={onClose}
              clientSecret={clientSecret}
            />
          </Elements>
        )}
      </div>
    </div>
  );
};

export default PaymentModal;