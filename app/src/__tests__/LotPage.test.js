import React from "react";
import "@testing-library/jest-dom";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import LotPage from "../pages/LotPage";
import { useNavigate } from "react-router-dom";
import { createReservationWithDuration } from "../api/reservations";
import { Auth } from "aws-amplify";

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: jest.fn(),
}));

jest.mock("../api/reservations", () => ({
  createReservation: jest.fn(),
  createReservationWithDuration: jest.fn(),
}));


jest.mock('@stripe/react-stripe-js', () => ({
  Elements: ({ children }) => <div data-testid="stripe-elements-wrapper">{children}</div>,
  PaymentElement: () => <div data-testid="mock-payment-element">Mock Payment Form</div>,
  useStripe: () => ({
    confirmPayment: jest.fn().mockResolvedValue({ error: null }),
  }),
  useElements: () => ({
    submit: jest.fn().mockResolvedValue({ error: null }),
  }),
}));

jest.mock('@stripe/stripe-js', () => ({
  loadStripe: jest.fn(() => Promise.resolve({})),
}));


describe("LotPage", () => {
  const mockNavigate = jest.fn();

  beforeAll(() => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    jest.spyOn(console, "warn").mockImplementation(() => {});
    jest.spyOn(console, "log").mockImplementation(() => {});
  });

  afterAll(() => {
    if (jest.isMockFunction(console.error)) console.error.mockRestore();
    if (jest.isMockFunction(console.warn)) console.warn.mockRestore();
    if (jest.isMockFunction(console.log)) console.log.mockRestore();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useNavigate.mockReturnValue(mockNavigate);

    // Manually mock the methods we care about
    jest.spyOn(Auth, "currentAuthenticatedUser").mockImplementation(() =>
      Promise.resolve({
        attributes: { sub: "test-driver-id" },
        username: "test-user",
      })
    );

    jest.spyOn(Auth, "currentSession").mockImplementation(() =>
      Promise.resolve({
        getIdToken: () => ({
          getJwtToken: () => "mock-jwt-token-for-tests",
        }),
        getAccessToken: () => ({
          getJwtToken: () => "mock-access-token",
        }),
      })
    );

  });

  function renderComponent(initialEntry = "/lot/lot-001") {
    return render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/lot/:lotId" element={<LotPage />} />
        </Routes>
      </MemoryRouter>
    );
  }

  const mockLot = {
    name: "Test Parking Lot",
    address: "123 Main St",
    spots: [
      { spotId: "A1", spotType: "regular", status: "available" },
      { spotId: "A2", spotType: "handicapped", status: "occupied" },
    ],
  };

  const setupFetch = () => {
    global.fetch = jest.fn((url, opts) => {
      if (url.includes("parking-lots")) {
        return Promise.resolve({ ok: true, json: async () => mockLot });
      }
      if (url.includes("save-lots")) {
        if (opts?.method === "POST") {
          return Promise.resolve({ ok: true, json: async () => ({ success: true }) });
        }
        return Promise.resolve({ ok: true, json: async () => [] });
      }

        // Handle createPaymentIntent 
      if (url.includes("createPaymentIntent")) { 
        if (opts?.method === "POST") {
          return Promise.resolve({
            ok: true,
            json: async () => ({
              clientSecret: "pi_test_123_secret_abc_def_ghi"  // fake client secret (Stripe format)
            })
          });
        }
      }

      return Promise.resolve({ ok: false });
    });
  };

  test("renders loading state initially", () => {
    renderComponent();
    expect(screen.getByText(/loading lot details/i)).toBeInTheDocument();
  });

  test("renders lot data correctly", async () => {
    setupFetch();

    renderComponent();

    expect(await screen.findByText(/test parking lot/i)).toBeInTheDocument();
    expect(screen.getByText(/spot number/i)).toBeInTheDocument();

    const tableBody = screen.getAllByRole("row");
    const rowA1 = tableBody.find(row => within(row).queryByText("1"));
    expect(within(rowA1).getByText("available")).toHaveStyle("color: green");

    const rowA2 = tableBody.find(row => within(row).queryByText("2"));
    expect(within(rowA2).getByText("occupied")).toHaveStyle("color: red");
  });

  test("handles API error", async () => {
    global.fetch = jest.fn((url) =>
      url.includes("parking-lots") ? Promise.resolve({ ok: false }) : Promise.resolve({ ok: true, json: async () => [] })
    );

    renderComponent();
    expect(await screen.findByText(/error: failed to fetch lot data/i)).toBeInTheDocument();
  });

  test("handles empty spots", async () => {
    global.fetch = jest.fn((url) =>
      url.includes("parking-lots")
        ? Promise.resolve({ ok: true, json: async () => ({ name: "Empty Lot", address: "456 Side St", spots: [] }) })
        : Promise.resolve({ ok: true, json: async () => [] })
    );

    renderComponent("/lot/lot-002");
    expect(await screen.findByText(/empty lot/i)).toBeInTheDocument();
    expect(screen.getByText(/no spots found/i)).toBeInTheDocument();
  });

  test("back button calls navigate", async () => {
    setupFetch();

    renderComponent();
    await screen.findByText(/test parking lot/i);

    fireEvent.click(screen.getByText(/back/i));
    expect(mockNavigate).toHaveBeenCalledWith(-1);
  });

  test("reserves an available spot successfully", async () => {
    setupFetch();
    createReservationWithDuration.mockResolvedValue({});

    renderComponent();
    await screen.findByText("1");

    fireEvent.click(screen.getByText("Reserve"));

    // Wait for modal
    await waitFor(() => {
      expect(screen.getByText(/complete reservation/i)).toBeInTheDocument();
    });

    // Wait for loading to finish
    await waitFor(() => {
      expect(screen.queryByText(/loading secure payment form/i)).not.toBeInTheDocument();
    }, { timeout: 5000 });

    // Then check for Pay button
    expect(screen.getByRole("button", { name: /pay/i })).toBeInTheDocument();

    // Click Pay to trigger success flow
    const payButton = screen.getByRole("button", { name: /pay/i });
    fireEvent.click(payButton);

    // Wait for optimistic update: spot becomes reserved
    await waitFor(() => {
      expect(screen.getByText("reserved")).toBeInTheDocument();
    }, { timeout: 2000 });

    // Confirm action is now disabled (no button, shows "—")
    const tableBody = screen.getAllByRole("row");
    const updatedRowA1 = tableBody.find(row => within(row).queryByText("1"));
    expect(within(updatedRowA1).queryByRole("button")).not.toBeInTheDocument();
    expect(within(updatedRowA1).getByText("—")).toBeInTheDocument();

    // Confirm the API was called
    await waitFor(() =>
      expect(createReservationWithDuration).toHaveBeenCalledWith(
        "test-driver-id",
        "lot-001",
        "A1",
        60
      )
    );
  });

  test("shows reserve error if reservation fails", async () => {
    setupFetch();
    createReservationWithDuration.mockRejectedValue(new Error("Reservation failed"));

    renderComponent();
    await screen.findByText("1");

    fireEvent.click(screen.getByText("Reserve"));

    await screen.findByText(/complete reservation/i);

    const payButton = await screen.findByRole("button", { name: /pay/i });

    fireEvent.click(payButton);

    expect(await screen.findByText(/reservation failed/i)).toBeInTheDocument();
  });

  test("saves a lot successfully", async () => {
    setupFetch();

    renderComponent();
    await screen.findByText("Test Parking Lot");

    const saveButton = screen.getByText(/save lot/i);
    fireEvent.click(saveButton);

    await waitFor(() => expect(saveButton).toBeDisabled());
  });

  test("does not save a lot if already saved", async () => {
    global.fetch = jest.fn((url, opts) => {
      if (url.includes("parking-lots")) {
        return Promise.resolve({
          ok: true,
          json: async () => mockLot,
        });
      }

      if (url.includes("save-lots")) {
        return Promise.resolve({
          ok: true,
          json: async () => [{ lotId: "lot-001" }],
        });
      }

      return Promise.resolve({ ok: false });
    });

    renderComponent();
    await screen.findByText("Test Parking Lot");

    const saveButton = screen.getByRole("button", { name: /save lot/i });

    await waitFor(() => expect(saveButton).toBeDisabled());
  });

  test("shows alert if save lot fails", async () => {
    global.fetch = jest.fn((url, opts) =>
      url.includes("parking-lots")
        ? Promise.resolve({ ok: true, json: async () => mockLot })
        : url.includes("save-lots")
        ? Promise.resolve({ ok: false, text: async () => "Error" })
        : Promise.resolve({ ok: true, json: async () => [] })
    );

    window.alert = jest.fn();

    renderComponent();
    await screen.findByText("Test Parking Lot");

    fireEvent.click(screen.getByText(/save lot/i));

    await waitFor(() => expect(window.alert).toHaveBeenCalledWith(expect.stringContaining("Error saving lot")));
  });

  test("initializes spot filters from homepage query params", async () => {
    setupFetch();

    renderComponent("/lot/lot-001?spotType=Regular&availability=Available");

    expect(await screen.findByText(/test parking lot/i)).toBeInTheDocument();
    expect(screen.getByDisplayValue("Regular")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Available")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.queryByText("2")).not.toBeInTheDocument();
  });

  test("allows changing the lot filters after load", async () => {
    setupFetch();

    renderComponent("/lot/lot-001?spotType=Regular&availability=Available");

    expect(await screen.findByText("1")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/filter spots by type/i), {
      target: { value: "All" },
    });
    fireEvent.change(screen.getByLabelText(/filter spots by availability/i), {
      target: { value: "Occupied" },
    });

    expect(await screen.findByText("2")).toBeInTheDocument();
    expect(screen.queryByText("1")).not.toBeInTheDocument();
  });
});
