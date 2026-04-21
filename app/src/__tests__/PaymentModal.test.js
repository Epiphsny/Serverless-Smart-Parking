import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import PaymentModal from '../components/PaymentModal';
import { Auth } from 'aws-amplify';

// Mock Stripe (prevent real frame loads)
jest.mock('@stripe/react-stripe-js', () => ({
  Elements: ({ children }) => <div data-testid="stripe-elements">{children}</div>,
  PaymentElement: () => <div data-testid="payment-element">Mock Payment Element</div>,
  useStripe: () => ({}),
  useElements: () => ({}),
}));

jest.mock('@stripe/stripe-js', () => ({
  loadStripe: jest.fn(() => Promise.resolve({})),
}));

// Mock Auth
jest.mock('aws-amplify', () => ({
  Auth: {
    currentSession: jest.fn(),
  },
}));

describe('PaymentModal', () => {
  const defaultProps = {
    isOpen: true,
    spotId: 'lot-001-spot-001',
    lotId: 'lot-001',
    reservationPrice: 5.00,
    onClose: jest.fn(),
    onReservationSuccess: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();
  });

  test('shows loading state initially, then error when payment intent fetch fails', async () => {
    const mockErrorMessage = 'Payment service unavailable'; 

    Auth.currentSession.mockResolvedValue({
        getIdToken: () => ({ getJwtToken: () => 'mock-token' }),
    });

    global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: async () => ({ error: mockErrorMessage }),
    });

    render(<PaymentModal {...defaultProps} />);

    expect(screen.getByText(/loading secure payment form/i)).toBeInTheDocument();

    await waitFor(() => {
        expect(screen.getByText(mockErrorMessage)).toBeInTheDocument();
    }, { timeout: 2000 });

    expect(screen.getByRole('button', { name: /close/i })).toBeInTheDocument();
    expect(screen.queryByTestId('stripe-elements')).not.toBeInTheDocument();
    });

  test('shows loading state, then renders PaymentForm when clientSecret is received', async () => {
    // Mock Auth
    Auth.currentSession.mockResolvedValue({
      getIdToken: () => ({ getJwtToken: () => 'mock-token' }),
    });

    // Mock successful payment intent fetch
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        clientSecret: 'pi_test_123_secret_abc',
      }),
    });

    render(<PaymentModal {...defaultProps} />);

    // Loading first
    expect(screen.getByText(/loading secure payment form/i)).toBeInTheDocument();

    // Then Stripe form appears
    await waitFor(() => {
      expect(screen.getByTestId('stripe-elements')).toBeInTheDocument();
    });

    expect(screen.getByTestId('payment-element')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /pay \$5\.00 & reserve/i })).toBeInTheDocument();

    // No error or "preparing" message
    expect(screen.queryByText(/failed to prepare/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/preparing payment configuration/i)).not.toBeInTheDocument();
  });
});