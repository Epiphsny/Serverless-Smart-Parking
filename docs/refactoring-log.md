Here is a log of the code refactoring to follow SOLID design principles:

## 1. Single Responsibility Principle (SRP) - HTTP Request Abstraction

**File**: `app/src/api/reservations.js`

**Problem**: Each API function (lines 19-72) duplicates HTTP request + error handling logic:
- `fetchReservations()` - repeated fetch/error pattern
- `createReservationWithDuration()` - repeated fetch/error pattern
- `updateReservation()` - repeated fetch/error pattern
- `deleteReservation()` - repeated fetch/error pattern

**SOLID Violation**: Each function has 2 responsibilities:
1. Business logic (what reservation operation to perform)
2. HTTP mechanics (fetch, error handling, header management)

**Improvement Made**: Extract HTTP concern into reusable helper

```javascript
// Added helper function (line 14-22 before existing functions)
async function makeAuthenticatedRequest(url, options = {}) {
  const headers = await getAuthHeaders();
  const response = await fetch(url, {
    ...options,
    headers: { ...headers, ...(options.headers || {}) }
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || `Failed: ${response.status}`);
  return data;
}
```

**Result**:
- Each function now has single responsibility: define the operation
- HTTP mechanics centralized in one place
- Changes to error handling or headers only need one edit
- Easier to add retry logic or logging globally

---

## 2. Dependency Inversion Principle (DIP) - Reservation Data Abstraction

**File**: `app/src/pages/HomePage.js`

**Problem**: HomePage directly calls `fetchReservations()` and manages all state internally (lines 143-163):
```javascript
// Direct dependency on fetchReservations implementation
async function loadReservations(driverId) {
  // ... component tightly coupled to this specific function
  const data = await fetchReservations(driverId);
}
```

**SOLID Violation**: HomePage depends on concrete implementation, making it hard to:
- Test without real API calls
- Swap API implementation
- Share loading/error logic across pages

**Improvement Made**: Custom hook encapsulating this dependency

```javascript
// New file: app/src/hooks/useReservations.js
export function useReservations(driverId) {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [durationByReservationId, setDurationByReservationId] = useState({});

  useEffect(() => {
    if (!driverId) {
      setReservationsLoading(false);
      return;
    }

    (async () => {
      try {
        const data = await fetchReservations(driverId);
        setReservations(data);
        setDurationByReservationId(
          data.reduce((acc, r) => {
            acc[r.reservationId] = r.durationMinutes ?? 60;
            return acc;
          }, {})
        );
      } catch {
        setError("Could not load reservations.");
      } finally {
        setLoading(false);
      }
    })();
  }, [driverId]);

  return { reservations, loading, error, durationByReservationId, setReservations, setError };
}
```

**In HomePage**: Now depends on abstraction, not concrete API
```javascript
const { reservations, loading, error } = useReservations(userId);
```

**Result**:
- Reservation logic reusable in other pages
- Easy to mock for testing (inject different hook)
- Single source of truth for reservation state management
- Better separation of concerns (UI vs. data)

---

## 3. Single Responsibility Principle (SRP) - Saved Lots Abstraction

**File**: `app/src/pages/HomePage.js`

**Problem**: HomePage manages saved lots state (lines 93, 252-279) along with reservations, auth, search, filters

**SOLID Violation**: HomePage now has 5+ responsibilities:
1. Authentication
2. Reservation management
3. Saved lots management
4. Search functionality
5. UI rendering

**Improvement Made**: Extract saved lots logic into hook

```javascript
// New file: app/src/hooks/useSavedLots.js
export function useSavedLots(driverId) {
  const [savedLots, setSavedLots] = useState([]);

  // Load saved lots
  useEffect(() => {
    if (!driverId) return;

    (async () => {
      try {
        const res = await fetch(
          `https://ox54kcal7b.execute-api.ca-central-1.amazonaws.com/dev/save-lots?userId=${driverId}`
        );
        if (!res.ok) throw new Error("Failed to fetch saved lots");
        setSavedLots(await res.json());
      } catch (err) {
        console.error("Error loading saved lots:", err);
      }
    })();
  }, [driverId]);

  // Remove saved lot
  const removeSavedLot = useCallback(async (lotId) => {
    if (!driverId) return;
    try {
      const res = await fetch(
        "https://ox54kcal7b.execute-api.ca-central-1.amazonaws.com/dev/save-lots",
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: driverId, lotId }),
        }
      );
      if (!res.ok) throw new Error("Failed to remove saved lot");
      setSavedLots(prev => prev.filter(lot => lot.lotId !== lotId));
    } catch (err) {
      alert("Failed to remove saved lot");
    }
  }, [driverId]);

  return { savedLots, removeSavedLot };
}
```

**In HomePage**: Clean separation
```javascript
const { savedLots, removeSavedLot } = useSavedLots(userId);
// Remove 80+ lines of state management code
```

**Result**:
- Saved lots can be used in other pages independently
- Single responsibility: render home layout + orchestrate data
- Easier to test each concern in isolation

---

## 4. Open/Closed Principle (OCP) - Status Display Configuration

**File**: `app/src/pages/LotPage.jsx`

**Problem**: Status colors hardcoded inline (lines 380-386):
```javascript
<td style={{
  color: spot.status === "available" ? "green" : "red",
  fontWeight: "bold",
}}>
  {spot.status}
</td>
```

**SOLID Violation**: Adding new statuses or changing display requires modifying component code

**Improvement Made**: Extract to configuration constant

```javascript
// New file: app/src/constants/spotStatusConfig.js
export const SPOT_STATUS_CONFIG = {
  available: {
    color: "green",
    displayLabel: "Available",
    priority: 1,
  },
  occupied: {
    color: "red",
    displayLabel: "Occupied",
    priority: 3,
  },
  reserved: {
    color: "blue",
    displayLabel: "Reserved",
    priority: 2,
  },
};
```

**In Components**: Use configuration
```javascript
import { SPOT_STATUS_CONFIG } from "../constants/spotStatusConfig";

const statusConfig = SPOT_STATUS_CONFIG[spot.status];
<td style={{ color: statusConfig.color, fontWeight: "bold" }}>
  {statusConfig.displayLabel}
</td>
```

**Result**:
- Closed for modification: no component edits needed for new statuses
- Open for extension: add status to config file
- Consistent display across all components
- Easy to implement theme/styling changes
- Single source of truth for spot status display