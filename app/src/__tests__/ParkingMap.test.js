import React from "react";
import "@testing-library/jest-dom";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import ParkingMap from "../components/ParkingMap";
import { BrowserRouter } from "react-router-dom";

const mockNavigate = jest.fn();

beforeAll(() => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  jest.spyOn(console, "warn").mockImplementation(() => {});
});

afterAll(() => {
  if (jest.isMockFunction(console.error)) console.error.mockRestore();
  if (jest.isMockFunction(console.warn)) console.warn.mockRestore();
});

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

jest.mock("@react-google-maps/api", () => {
  return {
    useJsApiLoader: () => ({ isLoaded: true, loadError: null }),
    GoogleMap: ({ children }) => <div data-testid="google-map">{children}</div>,
    Marker: ({ title, onClick }) => <button onClick={onClick}>{title}</button>,
  };
});

global.fetch = jest.fn();

function renderComponent(filter = "All", availabilityFilter = "All", searchQuery = "") {
  return render(
    <BrowserRouter>
      <ParkingMap
        filter={filter}
        availabilityFilter={availabilityFilter}
        searchQuery={searchQuery}
      />
    </BrowserRouter>
  );
}

describe("ParkingMap", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("renders map container", async () => {
    fetch.mockResolvedValueOnce({ json: async () => [] });
    renderComponent();
    expect(screen.getByTestId("google-map")).toBeInTheDocument();
  });

  test("fetches parking lots and displays markers", async () => {
    const mockLots = [
      { lotId: "lot1", name: "Head Hall", latitude: 45.949, longitude: -66.641, totalSpots: 100 },
      { lotId: "lot2", name: "Tilley Hall", latitude: 45.947, longitude: -66.642, totalSpots: 80 },
    ];

    fetch
      .mockResolvedValueOnce({ json: async () => mockLots })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ spots: [{ spotType: "regular" }] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ spots: [{ spotType: "ev" }] }),
      });
    renderComponent();

    expect(await screen.findByText(/head hall \(100 spots\)/i)).toBeInTheDocument();
    expect(await screen.findByText(/tilley hall \(80 spots\)/i)).toBeInTheDocument();
  });

  test("clicking marker navigates to lot page", async () => {
    const mockLots = [{ lotId: "lot123", name: "Test Lot", latitude: 45.949, longitude: -66.641, totalSpots: 50 }];
    fetch
      .mockResolvedValueOnce({ json: async () => mockLots })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ spots: [{ spotType: "regular" }] }),
      });
    renderComponent();

    const marker = await screen.findByText(/test lot \(50 spots\)/i);
    fireEvent.click(marker);

    expect(mockNavigate).toHaveBeenCalledWith("/lot/lot123");
  });

  test("handles fetch error gracefully", async () => {
    fetch.mockRejectedValueOnce(new Error("API failure"));
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    renderComponent();
    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalled();
    });
    consoleSpy.mockRestore();
  });

  test("filters by spot type using case-insensitive values from lot details", async () => {
    const mockLots = [
      { lotId: "lot1", name: "Head Hall", latitude: 45.949, longitude: -66.641, totalSpots: 100 },
      { lotId: "lot2", name: "Tilley Hall", latitude: 45.947, longitude: -66.642, totalSpots: 80 },
    ];

    fetch
      .mockResolvedValueOnce({ json: async () => mockLots })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ spots: [{ spotType: "EV" }] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ spots: [{ spotType: "regular" }] }),
      });

    renderComponent("EV");

    expect(await screen.findByText(/head hall \(100 spots\)/i)).toBeInTheDocument();
    expect(screen.queryByText(/tilley hall \(80 spots\)/i)).not.toBeInTheDocument();
  });

  test("filters by availability using spot statuses from lot details", async () => {
    const mockLots = [
      { lotId: "lot1", name: "Head Hall", latitude: 45.949, longitude: -66.641, totalSpots: 100 },
      { lotId: "lot2", name: "Tilley Hall", latitude: 45.947, longitude: -66.642, totalSpots: 80 },
    ];

    fetch
      .mockResolvedValueOnce({ json: async () => mockLots })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ spots: [{ spotType: "regular", status: "reserved" }] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ spots: [{ spotType: "regular", status: "available" }] }),
      });

    renderComponent("All", "Reserved");

    expect(await screen.findByText(/head hall \(100 spots\)/i)).toBeInTheDocument();
    expect(screen.queryByText(/tilley hall \(80 spots\)/i)).not.toBeInTheDocument();
  });

  test("combines spot type and availability filters", async () => {
    const mockLots = [
      { lotId: "lot1", name: "Head Hall", latitude: 45.949, longitude: -66.641, totalSpots: 100 },
      { lotId: "lot2", name: "Tilley Hall", latitude: 45.947, longitude: -66.642, totalSpots: 80 },
      { lotId: "lot3", name: "Carleton Hall", latitude: 45.948, longitude: -66.643, totalSpots: 60 },
    ];

    fetch
      .mockResolvedValueOnce({ json: async () => mockLots })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ spots: [{ spotType: "EV", status: "occupied" }] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          spots: [
            { spotType: "EV", status: "available" },
            { spotType: "regular", status: "occupied" },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ spots: [{ spotType: "EV", status: "available" }] }),
      });

    renderComponent("EV", "Occupied");

    expect(await screen.findByText(/head hall \(100 spots\)/i)).toBeInTheDocument();
    expect(screen.queryByText(/tilley hall \(80 spots\)/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/carleton hall \(60 spots\)/i)).not.toBeInTheDocument();
  });

  test("filters by search query across lot fields", async () => {
    const mockLots = [
      { lotId: "lot1", name: "Head Hall", address: "123 Main St", latitude: 45.949, longitude: -66.641, totalSpots: 100 },
      { lotId: "lot2", name: "Tilley Hall", address: "456 Side St", latitude: 45.947, longitude: -66.642, totalSpots: 80 },
    ];

    fetch
      .mockResolvedValueOnce({ json: async () => mockLots })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ spots: [{ spotType: "regular" }] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ spots: [{ spotType: "ev" }] }),
      });

    renderComponent("All", "All", "main");

    expect(await screen.findByText(/head hall \(100 spots\)/i)).toBeInTheDocument();
    expect(screen.queryByText(/tilley hall \(80 spots\)/i)).not.toBeInTheDocument();
  });

  test("searches by lot title when name is not present", async () => {
    const mockLots = [
      { lotId: "lot1", title: "BMO Centre Parking Lot", latitude: 45.949, longitude: -66.641, totalSpots: 100 },
      { lotId: "lot2", title: "Kings Place Parking", latitude: 45.947, longitude: -66.642, totalSpots: 80 },
    ];

    fetch
      .mockResolvedValueOnce({ json: async () => mockLots })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ spots: [{ spotType: "regular" }] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ spots: [{ spotType: "regular" }] }),
      });

    renderComponent("All", "All", "bmo centre parking lot");

    expect(await screen.findByText(/bmo centre parking lot \(100 spots\)/i)).toBeInTheDocument();
    expect(screen.queryByText(/kings place parking \(80 spots\)/i)).not.toBeInTheDocument();
  });

  test("accepts wrapped lot collection responses and nested coordinates", async () => {
    fetch
      .mockResolvedValueOnce({
        json: async () => ({
          body: JSON.stringify([
            {
              lotId: "lot1",
              title: "Wrapped Lot",
              totalSpots: 40,
              coordinates: { latitude: "45.949", longitude: "-66.641" },
            },
          ]),
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          body: JSON.stringify({ spots: [{ spotType: "regular", status: "available" }] }),
        }),
      });

    renderComponent();

    expect(await screen.findByText(/wrapped lot \(40 spots\)/i)).toBeInTheDocument();
  });
});
