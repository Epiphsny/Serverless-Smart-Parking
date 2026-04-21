import {
  createParkingLotAvailabilityFilterStrategy,
  createParkingLotFilterStrategy,
  matchesParkingLotFilters,
  matchesParkingSpotFilters,
} from "../strategies/parkingLotFilterStrategies";

describe("Parking lot filter strategies", () => {
  const evLot = { spots: [{ spotType: "ev" }] };
  const regularLot = { spots: [{ spotType: "regular" }] };
  const accessibleLot = { spots: [{ spotType: "accessible" }] };
  const availableLot = { spots: [{ status: "available" }] };
  const reservedLot = { spots: [{ status: "reserved" }] };
  const occupiedLot = { spots: [{ status: "occupied" }] };

  test("All strategy matches every lot", () => {
    const strategy = createParkingLotFilterStrategy("All");
    expect(strategy.matches(evLot)).toBe(true);
    expect(strategy.matches(regularLot)).toBe(true);
    expect(strategy.matches(accessibleLot)).toBe(true);
  });

  test("Regular strategy matches only regular lots", () => {
    const strategy = createParkingLotFilterStrategy("Regular");
    expect(strategy.matches(regularLot)).toBe(true);
    expect(strategy.matches(evLot)).toBe(false);
  });

  test("EV strategy matches only EV lots", () => {
    const strategy = createParkingLotFilterStrategy("EV");
    expect(strategy.matches(evLot)).toBe(true);
    expect(strategy.matches(accessibleLot)).toBe(false);
  });

  test("EV strategy is case-insensitive", () => {
    const strategy = createParkingLotFilterStrategy("EV");
    expect(strategy.matches({ spots: [{ spotType: "EV" }] })).toBe(true);
    expect(strategy.matches({ spotType: "eV" })).toBe(true);
  });

  test("Accessible strategy matches only accessible lots", () => {
    const strategy = createParkingLotFilterStrategy("Accessible");
    expect(strategy.matches(accessibleLot)).toBe(true);
    expect(strategy.matches(regularLot)).toBe(false);
  });

  test("Unknown filter falls back to All strategy", () => {
    const strategy = createParkingLotFilterStrategy("Unknown");
    expect(strategy.matches(evLot)).toBe(true);
    expect(strategy.matches(regularLot)).toBe(true);
  });

  test("Availability strategy matches available lots", () => {
    const strategy = createParkingLotAvailabilityFilterStrategy("Available");
    expect(strategy.matches(availableLot)).toBe(true);
    expect(strategy.matches(reservedLot)).toBe(false);
  });

  test("Availability strategy matches reserved lots", () => {
    const strategy = createParkingLotAvailabilityFilterStrategy("Reserved");
    expect(strategy.matches(reservedLot)).toBe(true);
    expect(strategy.matches(occupiedLot)).toBe(false);
  });

  test("Availability strategy matches occupied lots", () => {
    const strategy = createParkingLotAvailabilityFilterStrategy("Occupied");
    expect(strategy.matches(occupiedLot)).toBe(true);
    expect(strategy.matches(availableLot)).toBe(false);
  });

  test("Unknown availability filter falls back to All strategy", () => {
    const strategy = createParkingLotAvailabilityFilterStrategy("Unknown");
    expect(strategy.matches(availableLot)).toBe(true);
    expect(strategy.matches(occupiedLot)).toBe(true);
  });

  test("combined filters require the same spot to match both type and availability", () => {
    const lot = {
      spots: [
        { spotType: "ev", status: "available" },
        { spotType: "regular", status: "occupied" },
      ],
    };

    expect(matchesParkingLotFilters(lot, "EV", "Occupied")).toBe(false);
    expect(matchesParkingLotFilters(lot, "EV", "Available")).toBe(true);
  });

  test("spot filters support accessible aliases and combined checks", () => {
    expect(
      matchesParkingSpotFilters(
        { spotType: "handicapped", status: "available" },
        "Accessible",
        "Available"
      )
    ).toBe(true);

    expect(
      matchesParkingSpotFilters(
        { spotType: "regular", status: "occupied" },
        "Accessible",
        "Available"
      )
    ).toBe(false);
  });
});
