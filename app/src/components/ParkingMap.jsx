import React, { useEffect, useState, useCallback } from "react";
import { GoogleMap, Marker, useJsApiLoader } from "@react-google-maps/api";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  matchesParkingLotFilters,
} from "../strategies/parkingLotFilterStrategies";
import {
  extractLotCollection,
  extractLotDetails,
  getLotPosition,
} from "../utils/parkingLotApi";

const containerStyle = {
  width: "100%",
  height: "400px",
};

const defaultCenter = {
  lat: 45.94605,
  lng: -66.64173,
};

const LOTS_ENDPOINT =
  "https://sidsiuhft0.execute-api.ca-central-1.amazonaws.com/dev/parking-lots";
const LOT_DETAILS_ENDPOINT =
  "https://5y6g4o5w16.execute-api.ca-central-1.amazonaws.com/dev/parking-lots";

function ParkingMap({
  filter = "All",
  availabilityFilter = "All",
  searchQuery = "",
}) {
  const [lots, setLots] = useState([]);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: process.env.REACT_APP_GOOGLE_MAPS_KEY,
  });

  useEffect(() => {
    async function loadLots() {
      try {
        const response = await fetch(LOTS_ENDPOINT); // Split this into a different function
        const data = extractLotCollection(await response.json());

        const enrichedLots = await Promise.all(
          data.map(async (lot) => {
            try {
              const detailResponse = await fetch(
                `${LOT_DETAILS_ENDPOINT}/${lot.lotId}`
              );
              if (!detailResponse.ok) return lot;
              const detailData = extractLotDetails(await detailResponse.json());
              return { ...lot, spots: detailData?.spots || [] };
            } catch {
              return lot;
            }
          })
        );

        setLots(enrichedLots);
      } catch (err) {
        console.error("Failed to fetch lots:", err);
      }
    }
    loadLots();
  }, []);

  const renderMarkers = useCallback(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    function matchesSearchQuery(lot) {
      if (!normalizedQuery) return true;
      const searchableFields = [
        lot?.name,
        lot?.title,
        lot?.lotTitle,
        lot?.lotId,
        lot?.address,
      ]
        .filter(Boolean)
        .map((value) => String(value).toLowerCase());
      return searchableFields.some((value) => value.includes(normalizedQuery));
    }

    return lots
      .filter(
        (lot) =>
          matchesParkingLotFilters(lot, filter, availabilityFilter) &&
          matchesSearchQuery(lot)
      )
      .map((lot) => {
        const position = getLotPosition(lot);
        if (!position || !lot?.lotId) {
          return null;
        }

        return (
          <Marker
            key={lot.lotId}
            position={position}
            onClick={() => {
              const currentFilters = searchParams.toString();
              navigate(`/lot/${lot.lotId}${currentFilters ? `?${currentFilters}` : ""}`);
            }}
            title={`${lot.name ?? lot.title ?? lot.lotTitle ?? lot.lotId} (${lot.totalSpots ?? lot.spots?.length ?? 0} spots)`}
          />
        );
      });
  }, [lots, filter, availabilityFilter, searchQuery, navigate, searchParams]);

  if (loadError) return <div>Error loading map</div>;
  if (!isLoaded) return <div>Loading map...</div>;

  return (
    <GoogleMap
      mapContainerStyle={containerStyle}
      center={defaultCenter}
      zoom={16}
    >
      {renderMarkers()}
    </GoogleMap>
  );
}

export default ParkingMap;
