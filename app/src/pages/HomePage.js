import React, { useEffect, useMemo, useRef, useState } from "react";
import "./HomePage.css";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Amplify, Auth } from "aws-amplify";
import awsConfig from "../awsConfig";
import ParkingMap from "../components/ParkingMap";
import {
  AVAILABILITY_FILTER_OPTIONS,
  SPOT_TYPE_FILTER_OPTIONS,
} from "../strategies/parkingLotFilterStrategies";
import { fetchReservations } from "../api/reservations";
import { extractLotCollection, getSpotNumberDisplay } from "../utils/parkingLotApi";

Amplify.configure(awsConfig);

const LOTS_ENDPOINT =
  "https://sidsiuhft0.execute-api.ca-central-1.amazonaws.com/dev/parking-lots";
const SEARCH_SUGGESTION_LIMIT = 5;
const DEFAULT_SPOT_TYPE_FILTER = "All";
const DEFAULT_AVAILABILITY_FILTER = "All";

function getValidFilterValue(value, options, defaultValue) {
  return options.includes(value) ? value : defaultValue;
}

function getLotDisplayTitle(lot) {
  return lot?.name ?? lot?.title ?? lot?.lotTitle ?? lot?.lotId ?? "Unknown Lot";
}

function getLotMatchScore(lot, normalizedQuery) {
  const fields = [
    lot?.name,
    lot?.title,
    lot?.lotTitle,
    lot?.lotId,
    lot?.address,
  ]
    .filter(Boolean)
    .map((value) => String(value).toLowerCase());

  let bestScore = 0;
  for (const field of fields) {
    if (field === normalizedQuery) {
      bestScore = Math.max(bestScore, 100);
      continue;
    }
    if (field.startsWith(normalizedQuery)) {
      bestScore = Math.max(bestScore, 85);
      continue;
    }
    const words = field.split(/\s+/);
    if (words.some((word) => word.startsWith(normalizedQuery))) {
      bestScore = Math.max(bestScore, 70);
      continue;
    }
    if (field.includes(normalizedQuery)) {
      bestScore = Math.max(bestScore, 55);
    }
  }

  return bestScore;
}

function HomePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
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
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get("search") || "");
  const [searchableLots, setSearchableLots] = useState([]);
  const [openFilterMenu, setOpenFilterMenu] = useState(null);
  const [displayName, setDisplayName] = useState("Driver");
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);
  const filterMenusRef = useRef(null);
  const [reservations, setReservations] = useState([]);
  const [reservationsLoading, setReservationsLoading] = useState(true);
  const [reservationsError, setReservationsError] = useState("");
  const [userId, setUserId] = useState(null);
  const [savedLots, setSavedLots] = useState([]);

  const lotsById = useMemo(() => {
    const map = {};
    searchableLots.forEach(lot => {
      if (lot?.lotId) map[lot.lotId] = lot;
    });
    return map;
  }, [searchableLots]);

  // Load driver info, reservations, and saved lots

  const lotPageQueryString = useMemo(() => {
    const nextParams = new URLSearchParams();
    const trimmedSearch = searchQuery.trim();

    if (selectedSpotTypeFilter !== DEFAULT_SPOT_TYPE_FILTER) {
      nextParams.set("spotType", selectedSpotTypeFilter);
    }

    if (selectedAvailabilityFilter !== DEFAULT_AVAILABILITY_FILTER) {
      nextParams.set("availability", selectedAvailabilityFilter);
    }

    if (trimmedSearch) {
      nextParams.set("search", trimmedSearch);
    }

    const nextQueryString = nextParams.toString();
    return nextQueryString ? `?${nextQueryString}` : "";
  }, [searchQuery, selectedAvailabilityFilter, selectedSpotTypeFilter]);
  useEffect(() => {
    let isMounted = true;

    async function loadDriverName() {
      try {
        const user = await Auth.currentAuthenticatedUser();
        const attrs = user?.attributes || {};
        const first = attrs.given_name?.trim() || "";
        const last = attrs.family_name?.trim() || "";
        const full = `${first} ${last}`.trim();
        const name = full || attrs.name?.trim();
        if (isMounted && name) setDisplayName(name);
      } catch {}
    }

    async function loadReservations(driverId) {
      try {
        const user = await Auth.currentAuthenticatedUser();
        const driverId = user?.attributes?.sub;
        if (!driverId) return;
        const data = await fetchReservations(driverId);
        if (isMounted) {
          setReservations(data);
        }
      } catch {
        if (isMounted) setReservationsError("Could not load reservations.");
      } finally {
        if (isMounted) setReservationsLoading(false);
      }
    }

    async function loadSavedLots(driverId) {
      try {
        const res = await fetch(
          `https://ox54kcal7b.execute-api.ca-central-1.amazonaws.com/dev/save-lots?userId=${driverId}`
        );
        if (!res.ok) throw new Error("Failed to fetch saved lots");
        const data = await res.json();
        if (isMounted) setSavedLots(data);
      } catch (err) {
        console.error("Error loading saved lots:", err);
      }
    }

    Auth.currentAuthenticatedUser()
      .then(user => {
        const id = user?.attributes?.sub;
        setUserId(id);
        if (id) {
          loadReservations(id);
          loadSavedLots(id);
        }
        loadDriverName();
      })
      .catch(() => {});

    return () => { isMounted = false; };
  }, []);

  // Load searchable lots for search bar
  useEffect(() => {
    let isMounted = true;
    async function loadSearchableLots() {
      try {
        const response = await fetch(LOTS_ENDPOINT);
        if (!response.ok) return;
        const data = extractLotCollection(await response.json());
        if (isMounted && Array.isArray(data)) setSearchableLots(data);
      } catch {}
    }
    loadSearchableLots();
    return () => { isMounted = false; };
  }, []);

  const rankedSuggestions = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    if (!normalizedQuery) return [];
    return searchableLots
      .map(lot => ({
        lotId: lot?.lotId,
        title: getLotDisplayTitle(lot),
        score: getLotMatchScore(lot, normalizedQuery),
      }))
      .filter(lot => lot.lotId && lot.score > 0)
      .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
      .slice(0, SEARCH_SUGGESTION_LIMIT);
  }, [searchQuery, searchableLots]);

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
    const nextSearchQuery = searchParams.get("search") || "";

    setSelectedSpotTypeFilter((current) =>
      current === nextSpotType ? current : nextSpotType
    );
    setSelectedAvailabilityFilter((current) =>
      current === nextAvailability ? current : nextAvailability
    );
    setSearchQuery((current) =>
      current === nextSearchQuery ? current : nextSearchQuery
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

    const trimmedSearch = searchQuery.trim();
    if (!trimmedSearch) {
      nextParams.delete("search");
    } else {
      nextParams.set("search", trimmedSearch);
    }

    const currentParams = searchParams.toString();
    const updatedParams = nextParams.toString();

    if (currentParams !== updatedParams) {
      setSearchParams(nextParams, { replace: true });
    }
  }, [
    searchParams,
    searchQuery,
    selectedAvailabilityFilter,
    selectedSpotTypeFilter,
    setSearchParams,
  ]);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        filterMenusRef.current &&
        !filterMenusRef.current.contains(event.target)
      ) {
        setOpenFilterMenu(null);
      }

      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target)
      ) {
        setIsAccountMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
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

  async function removeSavedLot(lotId) {
    if (!userId) return;
    try {
      const res = await fetch(
        "https://ox54kcal7b.execute-api.ca-central-1.amazonaws.com/dev/save-lots",
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId, lotId }),
        }
      );
      if (!res.ok) throw new Error("Failed to remove saved lot");
      setSavedLots(prev => prev.filter(lot => lot.lotId !== lotId));
    } catch (err) {
      console.error("Error removing saved lot:", err);
      alert("Failed to remove saved lot");
    }
  }


  return (
    <div className="dashboard">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar__brand"><h2>Park Pro</h2></div>
        <nav className="sidebar__nav">
          <Link to="/reservations" className="sidebar__link">Reservations</Link>
          <Link to="/faq" className="sidebar__link">FAQ</Link>
          <Link to="/settings" className="sidebar__link">Settings</Link>
        </nav>
        <div className="sidebar__footer">
          <button className="sidebar__link sidebar__logout" onClick={handleLogout}>Log out</button>
        </div>
      </aside>

      {/* Main content */}
      <main className="main">
        {/* Top Bar */}
        <header className="topbar">
          <div className="search">
            <div className="search__inputWrap">
              <input
                className="search__input"
                placeholder="Search parking lots..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                aria-label="Search parking lots"
              />
              {rankedSuggestions.length > 0 && (
                <ul className="search__suggestions">
                  {rankedSuggestions.map(lot => (
                    <li key={lot.lotId}>
                      <Link
                        className="search__suggestionItem"
                        to={`/lot/${lot.lotId}${lotPageQueryString}`}
                        onClick={() => setSearchQuery(lot.title)}
                      >
                        {lot.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="search__filters" ref={filterMenusRef}>
              <div className="search__filterWrap">
                <button
                  className="search__filter"
                  onClick={() =>
                    setOpenFilterMenu((open) => (open === "spotType" ? null : "spotType"))
                  }
                >
                  Spot Type: {selectedSpotTypeFilter}
                </button>
                {openFilterMenu === "spotType" && (
                  <div className="search__filterMenu">
                    {SPOT_TYPE_FILTER_OPTIONS.map((option) => (
                      <button
                        key={option}
                        className={`search__filterOption ${selectedSpotTypeFilter === option ? "active" : ""}`}
                        onClick={() => {
                          setSelectedSpotTypeFilter(option);
                          setOpenFilterMenu(null);
                        }}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="search__filterWrap">
                <button
                  className="search__filter"
                  onClick={() =>
                    setOpenFilterMenu((open) => (open === "availability" ? null : "availability"))
                  }
                >
                  Availability: {selectedAvailabilityFilter}
                </button>
                {openFilterMenu === "availability" && (
                  <div className="search__filterMenu">
                    {AVAILABILITY_FILTER_OPTIONS.map((option) => (
                      <button
                        key={option}
                        className={`search__filterOption ${selectedAvailabilityFilter === option ? "active" : ""}`}
                        onClick={() => {
                          setSelectedAvailabilityFilter(option);
                          setOpenFilterMenu(null);
                        }}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="topbar__right">
            <div className="accountMenu" ref={accountMenuRef}>
              <button className="pill pillButton" onClick={() => setIsAccountMenuOpen(open => !open)}>
                {displayName}
              </button>
              {isAccountMenuOpen && (
                <div className="accountMenu__dropdown" role="menu">
                  <Link className="accountMenu__item" to="/settings/profile" onClick={() => setIsAccountMenuOpen(false)}>Driver Profile</Link>
                  <Link className="accountMenu__item" to="/settings" onClick={() => setIsAccountMenuOpen(false)}>Settings</Link>
                  <button className="accountMenu__item accountMenu__logout" onClick={handleLogout}>Log out</button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Map section */}
        <section className="content">
          <div className="mapCard">
            <div className="mapCard__header"><h3>Map</h3></div>
            <ParkingMap
              filter={selectedSpotTypeFilter}
              availabilityFilter={selectedAvailabilityFilter}
              searchQuery={searchQuery}
            />
          </div>

          <div className="bottomGrid">
            <div className="card">
              <div className="card__header"><h3>Upcoming Reservations</h3></div>
              <div className="card__body">
                {reservationsLoading ? (
                  <p className="muted">Loading reservations...</p>
                ) : reservationsError ? (
                  <p className="muted">{reservationsError}</p>
                ) : reservations.length === 0 ? (
                  <p className="muted">No reservations to show yet.</p>
                ) : (
                  <ul className="reservationList">
                    {reservations.map(r => (
                      <li key={r.reservationId} className="reservationItem">
                        <span className="reservationLot">
                          {lotsById[r.lotId]?.name || r.lotId} — Spot {getSpotNumberDisplay(r.spotId)}
                        </span>
                        <span className="reservationStatus">{r.status}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="card">
              <div className="card__header"><h3>Saved Parking Lots</h3></div>
              <div className="card__body">
                {savedLots.length === 0 ? (
                  <p className="muted">No saved lots yet.</p>
                ) : (
                  <ul className="savedLotList">
                    {savedLots.map(lot => {
                      const fullLot = lotsById[lot.lotId];
                      const displayName = fullLot?.name || lot.lotId;

                      return (
                        <li key={lot.lotId} style={{ display: "flex", alignItems: "center", marginBottom: "6px" }}>
                          <span
                            style={{ cursor: "pointer", textDecoration: "underline", color: "#4a6fa5" }}
                            onClick={() => navigate(`/lot/${lot.lotId}${lotPageQueryString}`)}
                          >
                            {displayName}
                          </span>
                          <button
                            style={{
                              marginLeft: "10px",
                              fontSize: "0.8rem",
                              padding: "2px 6px",
                              cursor: "pointer",
                              backgroundColor: "#e74c3c",
                              color: "white",
                              border: "none",
                              borderRadius: "4px",
                            }}
                            onClick={() => removeSavedLot(lot.lotId)}
                          >
                            Remove
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default HomePage;
