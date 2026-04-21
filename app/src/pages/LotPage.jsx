import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { Amplify, Auth } from "aws-amplify";
import awsConfig from "../awsConfig";
import { createReservationWithDuration } from "../api/reservations";
import {
  AVAILABILITY_FILTER_OPTIONS,
  SPOT_TYPE_FILTER_OPTIONS,
  matchesParkingSpotFilters,
} from "../strategies/parkingLotFilterStrategies";
import { getSpotNumberDisplay } from "../utils/parkingLotApi";
import PaymentModal from '../components/PaymentModal';
import "./LotPage.css";

Amplify.configure(awsConfig);

const DEFAULT_SPOT_TYPE_FILTER = "All";
const DEFAULT_AVAILABILITY_FILTER = "All";

function getValidFilterValue(value, options, defaultValue) {
  return options.includes(value) ? value : defaultValue;
}

function LotPage() {
  const { lotId } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [lot, setLot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [driverId, setDriverId] = useState(null);
  const [reservingSpot, setReservingSpot] = useState(null);
  const [reserveError, setReserveError] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [savingLot, setSavingLot] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [selectedSpotTypeFilter, setSelectedSpotTypeFilter] = useState(() =>
    getValidFilterValue(
      searchParams.get("spotType"),
      SPOT_TYPE_FILTER_OPTIONS,
      DEFAULT_SPOT_TYPE_FILTER
    )
  );
  const [selectedAvailabilityFilter, setSelectedAvailabilityFilter] = useState(() =>
    getValidFilterValue(
      searchParams.get("availability"),
      AVAILABILITY_FILTER_OPTIONS,
      DEFAULT_AVAILABILITY_FILTER
    )
  );
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedSpotId, setSelectedSpotId] = useState(null);

  // Load authenticated driver ID
  useEffect(() => {
    Auth.currentAuthenticatedUser()
      .then((user) => setDriverId(user?.attributes?.sub ?? null))
      .catch(() => setDriverId(null));
  }, []);

  // Load lot + spots
  useEffect(() => {
    async function fetchLot() {
      try {
        const res = await fetch(
          `https://5y6g4o5w16.execute-api.ca-central-1.amazonaws.com/dev/parking-lots/${lotId}`
        );
        if (!res.ok) throw new Error("Failed to fetch lot data");
        const data = await res.json();

        setLot(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchLot();
  }, [lotId]);

  // Check if this lot is already saved for the user
  useEffect(() => {
    if (!driverId) return;

    async function fetchSavedLots() {
      try {
        console.log("Fetching saved lots for driverId:", driverId);
        const res = await fetch(
          `https://ox54kcal7b.execute-api.ca-central-1.amazonaws.com/dev/save-lots?userId=${driverId}`,
          { method: "GET" }
        );

        if (!res.ok) {
          console.error("Saved lots fetch failed, status:", res.status);
          return;
        }

        const savedLots = await res.json();
        console.log("Saved lots received:", savedLots);
        setIsSaved(savedLots.some((saved) => saved.lotId === lotId));
      } catch (err) {
        console.error("Error fetching saved lots:", err);
      }
    }

    fetchSavedLots();
  }, [driverId, lotId]);

  useEffect(() => {
    const nextSpotType = getValidFilterValue(
      searchParams.get("spotType"),
      SPOT_TYPE_FILTER_OPTIONS,
      DEFAULT_SPOT_TYPE_FILTER
    );
    const nextAvailability = getValidFilterValue(
      searchParams.get("availability"),
      AVAILABILITY_FILTER_OPTIONS,
      DEFAULT_AVAILABILITY_FILTER
    );

    setSelectedSpotTypeFilter((current) =>
      current === nextSpotType ? current : nextSpotType
    );
    setSelectedAvailabilityFilter((current) =>
      current === nextAvailability ? current : nextAvailability
    );
  }, [searchParams]);

  useEffect(() => {
    const nextParams = new URLSearchParams(searchParams);

    if (selectedSpotTypeFilter === DEFAULT_SPOT_TYPE_FILTER) {
      nextParams.delete("spotType");
    } else {
      nextParams.set("spotType", selectedSpotTypeFilter);
    }

    if (selectedAvailabilityFilter === DEFAULT_AVAILABILITY_FILTER) {
      nextParams.delete("availability");
    } else {
      nextParams.set("availability", selectedAvailabilityFilter);
    }

    const currentParams = searchParams.toString();
    const updatedParams = nextParams.toString();

    if (currentParams !== updatedParams) {
      setSearchParams(nextParams, { replace: true });
    }
  }, [
    searchParams,
    selectedAvailabilityFilter,
    selectedSpotTypeFilter,
    setSearchParams,
  ]);

  const filteredSpots = useMemo(() => {
    const spots = Array.isArray(lot?.spots) ? lot.spots : [];

    return spots.filter((spot) =>
      matchesParkingSpotFilters(
        spot,
        selectedSpotTypeFilter,
        selectedAvailabilityFilter
      )
    );
  }, [lot, selectedAvailabilityFilter, selectedSpotTypeFilter]);

  async function handleReserve(spotId) {
    if (!driverId) {
      setReserveError("You must be logged in to reserve a spot.");
      return;
    }

    // Instead of direct reservation, show payment modal for mock payments..
    setSelectedSpotId(spotId);
    setShowPaymentModal(true);
    setReserveError("");
  }

  // Handle successful payment, thennn create reservation
  async function handlePaymentSuccess() {
    if (!selectedSpotId) return;

    try {
      await createReservationWithDuration(driverId, lotId, selectedSpotId, durationMinutes);
      // Optimistic UI update like before...
      setLot((prev) => ({
        ...prev,
        spots: prev.spots.map((s) =>
          s.spotId === selectedSpotId ? { ...s, status: "reserved" } : s
        ),
      }));
      setShowPaymentModal(false);
      alert("Reservation successful!");
    } catch (err) {
      setReserveError(err.message || "Failed to create reservation after payment");
    } finally {
      setReservingSpot(null);
    }
  }

  async function handleSaveLot() {
  if (!driverId) {
    alert("You must be logged in to save a lot.");
    return;
  }
  if (isSaved) {
    alert("This lot is already saved!");
    return;
  }

  setSavingLot(true);
    try {
      console.log("Saving lot:", lotId, "for driver:", driverId);

      const res = await fetch(
        "https://ox54kcal7b.execute-api.ca-central-1.amazonaws.com/dev/save-lots",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
          },
          body: JSON.stringify({ userId: driverId, lotId }),
        }
      );

      console.log("Save lot response:", res);

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Failed to save lot. Status: ${res.status}, Body: ${text}`);
      }

      const result = await res.json();
      console.log("Save lot result:", result);

      if (result.success) {
        setIsSaved(true);
        alert("Lot saved successfully!");
      } else {
        throw new Error("Save lot Lambda returned unsuccessful response");
      }
    } catch (err) {
      console.error("Error saving lot:", err);
      alert("Error saving lot: " + err.message);
    } finally {
      setSavingLot(false);
    }
  }

  if (loading) return <div>Loading lot details...</div>;
  if (error) return <div>Error: {error}</div>;
  if (!lot) return <div>Lot not found</div>;

  return (
    <div className="lot-page" style={{ padding: "20px" }}>
      {/* Header */}
      <div
        className="lot-page-header"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "20px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <button
            onClick={() => navigate(-1)}
            style={{ padding: "8px 12px", fontSize: "14px", cursor: "pointer" }}
          >
            Back
          </button>

          <button
            onClick={handleSaveLot}
            disabled={savingLot || isSaved}
            style={{
              padding: "8px 12px",
              fontSize: "14px",
              cursor: savingLot || isSaved ? "not-allowed" : "pointer",
              backgroundColor: isSaved ? "#aaa" : "#28a745",
              color: "white",
              border: "none",
              borderRadius: "4px",
            }}
          >
            {isSaved ? "Saved" : savingLot ? "Saving..." : "Save Lot"}
          </button>
        </div>

        <h1>{lot.name}</h1>
        <div style={{ width: "60px" }} />
      </div>

      {/* Address */}
      <div style={{ marginBottom: "20px" }}>
        <p><strong>Address:</strong> {lot.address}</p>
      </div>

      <div
        style={{
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
          marginBottom: "20px",
        }}
      >
        <label>
          <span style={{ display: "block", fontWeight: "bold", marginBottom: "4px" }}>
            Spot Type
          </span>
          <select
            aria-label="Filter spots by type"
            value={selectedSpotTypeFilter}
            onChange={(event) => setSelectedSpotTypeFilter(event.target.value)}
          >
            {SPOT_TYPE_FILTER_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span style={{ display: "block", fontWeight: "bold", marginBottom: "4px" }}>
            Availability
          </span>
          <select
            aria-label="Filter spots by availability"
            value={selectedAvailabilityFilter}
            onChange={(event) => setSelectedAvailabilityFilter(event.target.value)}
          >
            {AVAILABILITY_FILTER_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      </div>

      {reserveError && (
        <p style={{ color: "red", marginBottom: "12px" }}>{reserveError}</p>
      )}

      <div style={{ marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
        <label htmlFor="reserve-duration"><strong>Reservation duration:</strong></label>
        <select
          id="reserve-duration"
          value={durationMinutes}
          onChange={(event) => setDurationMinutes(Number(event.target.value))}
        >
          <option value={30}>30 minutes</option>
          <option value={60}>1 hour</option>
          <option value={90}>1.5 hours</option>
          <option value={120}>2 hours</option>
          <option value={180}>3 hours</option>
        </select>
      </div>

      {/* Spots table */}
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th style={{ borderBottom: "1px solid #ccc", textAlign: "left", padding: "8px" }}>Spot Number</th>
            <th style={{ borderBottom: "1px solid #ccc", textAlign: "left", padding: "8px" }}>Type</th>
            <th style={{ borderBottom: "1px solid #ccc", textAlign: "left", padding: "8px" }}>Status</th>
            <th style={{ borderBottom: "1px solid #ccc", textAlign: "left", padding: "8px" }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {filteredSpots.length > 0 ? (
            filteredSpots.map((spot) => (
              <tr key={spot.spotId}>
                <td style={{ borderBottom: "1px solid #eee", padding: "8px" }}>
                  {getSpotNumberDisplay(spot)}
                </td>
                <td style={{ borderBottom: "1px solid #eee", padding: "8px" }}>{spot.spotType}</td>
                <td style={{
                  borderBottom: "1px solid #eee",
                  padding: "8px",
                  color: spot.status === "available" ? "green" : "red",
                  fontWeight: "bold",
                }}>
                  {spot.status}
                </td>
                <td style={{ borderBottom: "1px solid #eee", padding: "8px" }}>
                  {spot.status === "available" ? (
                    <button
                      onClick={() => handleReserve(spot.spotId)}
                      disabled={reservingSpot === spot.spotId}
                      style={{
                        padding: "4px 12px",
                        cursor: "pointer",
                        backgroundColor: "#4a6fa5",
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                      }}
                    >
                      {reservingSpot === spot.spotId ? "Reserving..." : "Reserve"}
                    </button>
                  ) : (
                    <span style={{ color: "#aaa", fontSize: "0.85rem" }}>—</span>
                  )}
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={4} style={{ padding: "8px", textAlign: "center" }}>
                No spots found
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {/* Render the payment modal */}
      <PaymentModal
        isOpen={showPaymentModal}
        spotId={selectedSpotId}
        lotId={lotId}
        reservationPrice={lot?.reservationPrice} 
        onClose={() => setShowPaymentModal(false)}
        onReservationSuccess={handlePaymentSuccess}
      />
    </div>
  );
}

export default LotPage;
