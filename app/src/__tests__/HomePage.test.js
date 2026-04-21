import React from "react";
import "@testing-library/jest-dom";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import HomePage from "../pages/HomePage";
import { Auth } from "aws-amplify";
import * as reservationsApi from "../api/reservations";

let lastParkingMapProps = null;

jest.mock("../components/ParkingMap", () => ({
  __esModule: true,
  default: (props) => {
    lastParkingMapProps = props;
    return <div data-testid="parking-map" />;
  },
}));

jest.mock("aws-amplify", () => ({
  Amplify: { configure: jest.fn() },
  Auth: {
    currentAuthenticatedUser: jest.fn(),
    signOut: jest.fn(),
  },
}));

jest.mock("../api/reservations", () => ({
  fetchReservations: jest.fn(),
}));

function renderComponent(initialEntry = "/home") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/home" element={<HomePage />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeAll(() => {
  jest.spyOn(console, "warn").mockImplementation(() => {});
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterAll(() => {
  console.warn.mockRestore();
  console.error.mockRestore();
});

describe("HomePage", () => {
  beforeEach(() => {
  jest.clearAllMocks();
  lastParkingMapProps = null;

  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => [],
  });

  Auth.currentAuthenticatedUser.mockResolvedValue({
    attributes: { given_name: "Test", family_name: "Driver", sub: "test-driver-id" },
  });

  reservationsApi.fetchReservations.mockResolvedValue([]);
});

  test("renders sidebar links and topbar", () => {
    renderComponent();
    const sidebar = screen.getByRole("navigation") || screen.getByRole("complementary");

    expect(screen.getByText(/Park Pro/i)).toBeInTheDocument();
    expect(sidebar).toHaveTextContent(/Reservations/i);
    expect(sidebar).toHaveTextContent(/FAQ/i);
    expect(sidebar).toHaveTextContent(/Settings/i);
  });

  test("loads and displays driver name from Auth", async () => {
    Auth.currentAuthenticatedUser.mockResolvedValue({
      attributes: { given_name: "John", family_name: "Doe" },
    });

    renderComponent();

    expect(await screen.findByText(/John Doe/i)).toBeInTheDocument();
  });

  test("account menu opens and closes", async () => {
    Auth.currentAuthenticatedUser.mockResolvedValue({
      attributes: { given_name: "John", family_name: "Doe" },
    });

    renderComponent();
    const accountButton = await screen.findByText(/John Doe/i);
    fireEvent.click(accountButton);

    const accountMenu = screen.getByRole("menu");
    expect(within(accountMenu).getByText(/Driver Profile/i)).toBeInTheDocument();
    expect(within(accountMenu).getByText(/Settings/i)).toBeInTheDocument();
    expect(within(accountMenu).getByText(/Log out/i)).toBeInTheDocument();

    fireEvent.mouseDown(document);
    await waitFor(() =>
      expect(screen.queryByText(/Driver Profile/i)).not.toBeInTheDocument()
    );
  });

  test("filter menus open and select options", () => {
    renderComponent();

    const spotTypeButton = screen.getByText(/Spot Type: All/i);
    fireEvent.click(spotTypeButton);

    const evOption = screen.getByText(/EV/i);
    fireEvent.click(evOption);

    expect(screen.getByText(/Spot Type: EV/i)).toBeInTheDocument();

    const availabilityButton = screen.getByText(/Availability: All/i);
    fireEvent.click(availabilityButton);

    const reservedOption = screen.getByText(/Reserved/i);
    fireEvent.click(reservedOption);

    expect(screen.getByText(/Availability: Reserved/i)).toBeInTheDocument();
    expect(lastParkingMapProps?.filter).toBe("EV");
    expect(lastParkingMapProps?.availabilityFilter).toBe("Reserved");
  });

  test("renders ParkingMap component", () => {
    renderComponent();
    expect(screen.getByTestId("parking-map")).toBeInTheDocument();
  });

  test("updates search query and passes it to ParkingMap", () => {
    renderComponent();

    const searchInput = screen.getByLabelText(/search parking lots/i);
    fireEvent.change(searchInput, { target: { value: "head hall" } });

    expect(searchInput).toHaveValue("head hall");
    expect(lastParkingMapProps?.searchQuery).toBe("head hall");
  });

  test("restores search and filters from url params", () => {
    renderComponent("/home?spotType=EV&availability=Occupied&search=head%20hall");

    expect(screen.getByText(/Spot Type: EV/i)).toBeInTheDocument();
    expect(screen.getByText(/Availability: Occupied/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/search parking lots/i)).toHaveValue("head hall");
    expect(lastParkingMapProps?.filter).toBe("EV");
    expect(lastParkingMapProps?.availabilityFilter).toBe("Occupied");
    expect(lastParkingMapProps?.searchQuery).toBe("head hall");
  });

  test("shows ranked search suggestions and links to lot page", async () => {
    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => [
        { lotId: "lot-1", title: "BMO Centre Parking Lot" },
        { lotId: "lot-2", title: "Brookside Parking" },
      ],
    });

    renderComponent();
    const searchInput = screen.getByLabelText(/search parking lots/i);
    fireEvent.change(searchInput, { target: { value: "bmo" } });

    const bmoLink = await screen.findByRole("link", {
      name: /bmo centre parking lot/i,
    });

    expect(bmoLink).toBeInTheDocument();
    expect(bmoLink).toHaveAttribute("href", "/lot/lot-1?search=bmo");
    expect(screen.queryByRole("link", { name: /brookside parking/i })).not.toBeInTheDocument();
  });

  test("passes selected filters into lot links", async () => {
    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => [{ lotId: "lot-1", title: "BMO Centre Parking Lot" }],
    });

    renderComponent("/home?spotType=EV&availability=Available&search=bmo");

    const bmoLink = await screen.findByRole("link", {
      name: /bmo centre parking lot/i,
    });

    expect(bmoLink).toHaveAttribute(
      "href",
      "/lot/lot-1?spotType=EV&availability=Available&search=bmo"
    );
  });

  test("loads search suggestions from wrapped lot collections", async () => {
    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        items: [{ lotId: "lot-1", title: "Wrapped BMO Lot" }],
      }),
    });

    renderComponent();
    fireEvent.change(screen.getByLabelText(/search parking lots/i), {
      target: { value: "wrapped" },
    });

    expect(await screen.findByRole("link", { name: /wrapped bmo lot/i })).toBeInTheDocument();
  });

  test("logout clears localStorage and calls Auth.signOut", async () => {
    Auth.currentAuthenticatedUser.mockResolvedValue({
      attributes: { given_name: "John", family_name: "Doe" },
    });

    renderComponent();
    const logoutButton = await screen.findByText(/Log out/i);
    const removeItemSpy = jest.spyOn(Storage.prototype, "removeItem");

    fireEvent.click(logoutButton);

    await waitFor(() => expect(Auth.signOut).toHaveBeenCalled());
    await waitFor(() => expect(removeItemSpy).toHaveBeenCalledWith("jwt"));
  });

  test("displays reservations when loaded", async () => {
    Auth.currentAuthenticatedUser.mockResolvedValue({ attributes: { sub: "driver-1" } });
    reservationsApi.fetchReservations.mockResolvedValue([
      { reservationId: "res-1", lotId: "lot-1", spotId: "A1", status: "reserved" },
    ]);
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => [{ lotId: "lot-1", name: "Lot One" }],
    });

    renderComponent();
    expect(await screen.findByText(/Lot One — Spot 1/i)).toBeInTheDocument();
    expect(screen.getByText(/reserved/i)).toBeInTheDocument();
  });

  test("shows error if reservations fail", async () => {
    Auth.currentAuthenticatedUser.mockResolvedValue({ attributes: { sub: "driver-1" } });
    reservationsApi.fetchReservations.mockRejectedValue(new Error("fail"));

    renderComponent();
    expect(await screen.findByText(/Could not load reservations/i)).toBeInTheDocument();
  });

  test("displays saved lots and allows removal", async () => {
    Auth.currentAuthenticatedUser.mockResolvedValue({ attributes: { sub: "driver-1" } });
    global.fetch = jest.fn((url, opts) => {
      if (opts?.method === "DELETE") return Promise.resolve({ ok: true });
      return Promise.resolve({ ok: true, json: async () => [{ lotId: "lot-1" }] });
    });

    renderComponent();
    const lotItem = await screen.findByText(/lot-1/i);
    expect(lotItem).toBeInTheDocument();

    const removeButton = screen.getByText(/Remove/i);
    fireEvent.click(removeButton);

    await waitFor(() => expect(screen.queryByText(/lot-1/i)).not.toBeInTheDocument());
  });

  test("alerts on failed saved lot removal", async () => {
    window.alert = jest.fn();
    Auth.currentAuthenticatedUser.mockResolvedValue({ attributes: { sub: "driver-1" } });
    global.fetch = jest.fn((url, opts) => {
      if (opts?.method === "DELETE") return Promise.resolve({ ok: false });
      return Promise.resolve({ ok: true, json: async () => [{ lotId: "lot-1" }] });
    });

    renderComponent();
    const removeButton = await screen.findByText(/Remove/i);
    fireEvent.click(removeButton);

    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Failed to remove saved lot"));
  });

  test("handles unauthenticated user gracefully", async () => {
    Auth.currentAuthenticatedUser.mockRejectedValue(new Error("unauth"));
    renderComponent();
    expect(await screen.findByText(/Park Pro/i)).toBeInTheDocument();
  });
});
