// GoF Strategy Pattern (traceability: docs/arc42/arc42.md §5.3):
// Each concrete strategy encapsulates matching rules for one filter family.
export const SPOT_TYPE_FILTER_OPTIONS = ["All", "Regular", "EV", "Accessible"];
export const AVAILABILITY_FILTER_OPTIONS = [
  "All",
  "Available",
  "Reserved",
  "Occupied",
];
export const FILTER_OPTIONS = SPOT_TYPE_FILTER_OPTIONS;

class ParkingLotFilterStrategy {
  normalizeType(value) {
    const normalizedValue = String(value || "").trim().toLowerCase();

    if (["accessible", "handicapped", "handicap", "disabled"].includes(normalizedValue)) {
      return "accessible";
    }

    if (["electric", "electric vehicle"].includes(normalizedValue)) {
      return "ev";
    }

    return normalizedValue;
  }

  normalizeStatus(value) {
    return String(value || "").trim().toLowerCase();
  }

  getLotTypes(lot) {
    const directTypes = [lot?.type, lot?.spotType];
    const listTypes = Array.isArray(lot?.spotTypes) ? lot.spotTypes : [];
    const nestedSpotTypes = Array.isArray(lot?.spots)
      ? lot.spots.map((spot) => spot?.spotType)
      : [];

    return [...directTypes, ...listTypes, ...nestedSpotTypes]
      .map((value) => this.normalizeType(value))
      .filter(Boolean);
  }

  getLotStatuses(lot) {
    const directStatuses = [lot?.status];
    const nestedSpotStatuses = Array.isArray(lot?.spots)
      ? lot.spots.map((spot) => spot?.status)
      : [];

    return [...directStatuses, ...nestedSpotStatuses]
      .map((value) => this.normalizeStatus(value))
      .filter(Boolean);
  }

  matches() {
    return true;
  }

  matchesSpot() {
    return true;
  }
}

class AllSpotsFilterStrategy extends ParkingLotFilterStrategy {
  matches() {
    return true;
  }
}

class RegularSpotsFilterStrategy extends ParkingLotFilterStrategy {
  matches(lot) {
    return this.getLotTypes(lot).includes("regular");
  }

  matchesSpot(spot) {
    return this.normalizeType(spot?.spotType) === "regular";
  }
}

class EVSpotsFilterStrategy extends ParkingLotFilterStrategy {
  matches(lot) {
    const types = this.getLotTypes(lot);
    return types.includes("ev") || types.includes("electric");
  }

  matchesSpot(spot) {
    const type = this.normalizeType(spot?.spotType);
    return type === "ev" || type === "electric";
  }
}

class AccessibleSpotsFilterStrategy extends ParkingLotFilterStrategy {
  matches(lot) {
    return this.getLotTypes(lot).includes("accessible");
  }

  matchesSpot(spot) {
    return this.normalizeType(spot?.spotType) === "accessible";
  }
}

class AllAvailabilityFilterStrategy extends ParkingLotFilterStrategy {
  matches() {
    return true;
  }
}

class AvailableSpotsFilterStrategy extends ParkingLotFilterStrategy {
  matches(lot) {
    return this.getLotStatuses(lot).includes("available");
  }

  matchesSpot(spot) {
    return this.normalizeStatus(spot?.status) === "available";
  }
}

class ReservedSpotsFilterStrategy extends ParkingLotFilterStrategy {
  matches(lot) {
    return this.getLotStatuses(lot).includes("reserved");
  }

  matchesSpot(spot) {
    return this.normalizeStatus(spot?.status) === "reserved";
  }
}

class OccupiedSpotsFilterStrategy extends ParkingLotFilterStrategy {
  matches(lot) {
    return this.getLotStatuses(lot).includes("occupied");
  }

  matchesSpot(spot) {
    return this.normalizeStatus(spot?.status) === "occupied";
  }
}

const SPOT_TYPE_FILTER_STRATEGIES = {
  All: new AllSpotsFilterStrategy(),
  Regular: new RegularSpotsFilterStrategy(),
  EV: new EVSpotsFilterStrategy(),
  Accessible: new AccessibleSpotsFilterStrategy(),
};

const AVAILABILITY_FILTER_STRATEGIES = {
  All: new AllAvailabilityFilterStrategy(),
  Available: new AvailableSpotsFilterStrategy(),
  Reserved: new ReservedSpotsFilterStrategy(),
  Occupied: new OccupiedSpotsFilterStrategy(),
};

// GoF Factory Method (simple factory):
// HomePage/ParkingMap ask for a strategy by filter type without knowing concrete classes.
export function createParkingLotFilterStrategy(filterType) {
  return SPOT_TYPE_FILTER_STRATEGIES[filterType] || SPOT_TYPE_FILTER_STRATEGIES.All;
}

export function createParkingLotAvailabilityFilterStrategy(filterType) {
  return (
    AVAILABILITY_FILTER_STRATEGIES[filterType] ||
    AVAILABILITY_FILTER_STRATEGIES.All
  );
}

export function matchesParkingLotFilters(
  lot,
  spotTypeFilter = "All",
  availabilityFilter = "All"
) {
  const spotTypeStrategy = createParkingLotFilterStrategy(spotTypeFilter);
  const availabilityStrategy =
    createParkingLotAvailabilityFilterStrategy(availabilityFilter);
  const lotMatchesType = spotTypeStrategy.matches(lot);
  const lotMatchesAvailability = availabilityStrategy.matches(lot);

  if (!lotMatchesType || !lotMatchesAvailability) {
    return false;
  }

  if (spotTypeFilter === "All" || availabilityFilter === "All") {
    return true;
  }

  const spots = Array.isArray(lot?.spots) ? lot.spots : [];
  if (spots.length === 0) {
    return false;
  }

  return spots.some(
    (spot) =>
      spotTypeStrategy.matchesSpot(spot) &&
      availabilityStrategy.matchesSpot(spot)
  );
}

export function matchesParkingSpotFilters(
  spot,
  spotTypeFilter = "All",
  availabilityFilter = "All"
) {
  const spotTypeStrategy = createParkingLotFilterStrategy(spotTypeFilter);
  const availabilityStrategy =
    createParkingLotAvailabilityFilterStrategy(availabilityFilter);

  return (
    spotTypeStrategy.matchesSpot(spot) &&
    availabilityStrategy.matchesSpot(spot)
  );
}
