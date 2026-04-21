import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Amplify, Auth } from "aws-amplify";
import awsConfig from "../awsConfig";
import { fetchReservations } from "../api/reservations";
import { extractLotCollection, getSpotNumberDisplay } from "../utils/parkingLotApi";
import "./ReservationsPage.css";

Amplify.configure(awsConfig);

const LOTS_ENDPOINT =
  "https://sidsiuhft0.execute-api.ca-central-1.amazonaws.com/dev/parking-lots";

function getLotDisplayTitle(lot) {
  return lot?.name ?? lot?.title ?? lot?.lotTitle ?? lot?.lotId ?? "Unknown Lot";
}

export default function ReservationsPage() {
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState("Driver");
  const [reservations, setReservations] = useState([]);
  const [reservationsLoading, setReservationsLoading] = useState(true);
  const [reservationsError, setReservationsError] = useState("");
  const [searchableLots, setSearchableLots] = useState([]);

  const lotsById = useMemo(() => {
    const map = {};
    searchableLots.forEach((lot) => {
      if (lot?.lotId) map[lot.lotId] = lot;
    });
    return map;
  }, [searchableLots]);

  useEffect(() => {
    let isMounted = true;

    async function loadDriverAndReservations() {
      try {
        const user = await Auth.currentAuthenticatedUser();
        const attrs = user?.attributes || {};
        const first = attrs.given_name?.trim() || "";
        const last = attrs.family_name?.trim() || "";
        const full = `${first} ${last}`.trim();
        const name = full || attrs.name?.trim();
        const driverId = attrs.sub;

        if (isMounted && name) setDisplayName(name);
        if (!driverId) return;

        const data = await fetchReservations(driverId);
        if (isMounted) setReservations(data);
      } catch {
        if (isMounted) setReservationsError("Could not load reservations.");
      } finally {
        if (isMounted) setReservationsLoading(false);
      }
    }

    async function loadSearchableLots() {
      try {
        const response = await fetch(LOTS_ENDPOINT);
        if (!response.ok) return;
        const data = extractLotCollection(await response.json());
        if (isMounted && Array.isArray(data)) setSearchableLots(data);
      } catch {}
    }

    loadDriverAndReservations();
    loadSearchableLots();

    return () => {
      isMounted = false;
    };
  }, []);

  async function handleLogout() {
    try {
      await Auth.signOut();
    } catch (error) {
      console.error("Sign out failed:", error);
    } finally {
      localStorage.removeItem("jwt");
      navigate("/login");
    }
  }

  return (
    <div className="reservationsPage">
      <aside className="reservationsSidebar">
        <div className="reservationsSidebar__brand"><h2>Park Pro</h2></div>
        <nav className="reservationsSidebar__nav">
          <Link to="/reservations" className="reservationsSidebar__link reservationsSidebar__link--active">
            Reservations
          </Link>
          <Link to="/faq" className="reservationsSidebar__link">FAQ</Link>
          <Link to="/settings" className="reservationsSidebar__link">Settings</Link>
        </nav>
        <div className="reservationsSidebar__footer">
          <button
            className="reservationsSidebar__link reservationsSidebar__logout"
            type="button"
            onClick={handleLogout}
          >
            Log out
          </button>
        </div>
      </aside>

      <main className="reservationsMain">
        <header className="reservationsHeader">
          <div>
            <p className="reservationsEyebrow">Reservation Center</p>
            <h1>Upcoming Reservations</h1>
            <p className="reservationsSubtitle">
              View all of your current reservations in one place.
            </p>
          </div>
          <div className="reservationsHeader__actions">
            <span className="reservationsPill">Welcome, {displayName}</span>
            <Link className="reservationsBackLink" to="/home">
              Back to Home
            </Link>
          </div>
        </header>

        <section className="reservationsPanel">
          {reservationsLoading ? (
            <p className="reservationsMuted">Loading reservations...</p>
          ) : reservationsError ? (
            <p className="reservationsMuted">{reservationsError}</p>
          ) : reservations.length === 0 ? (
            <p className="reservationsMuted">No reservations to show yet.</p>
          ) : (
            <ul className="reservationsList">
              {reservations.map((reservation) => (
                <li key={reservation.reservationId} className="reservationsList__item">
                  <div className="reservationsList__content">
                    <p className="reservationsList__lot">
                      {getLotDisplayTitle(lotsById[reservation.lotId])}
                    </p>
                    <p className="reservationsList__meta">
                      Lot {reservation.lotId} • Spot {getSpotNumberDisplay(reservation.spotId)}
                    </p>
                    <p className="reservationsList__meta">
                      Reservation ID: {reservation.reservationId}
                    </p>
                  </div>
                  <span className="reservationsList__status">{reservation.status}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
