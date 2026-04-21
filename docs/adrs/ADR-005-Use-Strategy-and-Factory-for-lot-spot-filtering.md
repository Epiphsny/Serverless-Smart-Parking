# ADR-005: Use Strategy and Factory Method for Lot Spot-Type Filtering
**Date:** 2026-03-07  
**Status:** Accepted

**Deciders:** Kaitlin Martin

**Quality Attribute(s):** Maintainability, Extensibility, Testability

---

## Context

Parking lot filtering by spot type (`All`, `Regular`, `EV`, `Accessible`) is used by the map view and needs to evolve without repeatedly changing UI rendering code.  
The backend data shape may vary (`type`, `spotType`, `spotTypes`, or nested `spots[].spotType`), and filtering logic should remain testable in isolation.

---

## Decision

Use two GoF patterns in the filtering module:

1. **Strategy Pattern** for concrete filtering behaviors per spot type.
2. **Factory Method (simple factory)** to select the correct strategy by filter key.

Implementation location:
- `app/src/strategies/parkingLotFilterStrategies.js`
- Consumed by `app/src/components/ParkingMap.jsx`

---

## Consequences

**Pros**
- Adds new filter types with minimal impact (new strategy + registry entry).
- Keeps map rendering logic clean and focused on UI responsibilities.
- Enables targeted unit tests for filtering behavior.

**Cons**
- Slightly more files/abstraction than inline filtering.
- Requires keeping strategy keys aligned with UI filter options.

---

## Related Decisions

- ADR-001: Use AWS Lambda for serverless
- ADR-004: Use AWS DynamoDB for state storage

