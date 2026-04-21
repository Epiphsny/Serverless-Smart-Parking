import { Auth } from "aws-amplify";
import awsConfig from "../awsConfig";

const GET_ENDPOINT = awsConfig.api.reservationsEndpoint;
const CREATE_ENDPOINT = awsConfig.api.createReservationEndpoint;

/**
 * Get the JWT token from the authenticated user.
 * @returns {Promise<string|null>} JWT token or null if not authenticated
 */
async function getAuthToken() {
  try {
    const session = await Auth.currentSession();
    const token = session.getIdToken().getJwtToken();
    console.log("Auth token retrieved successfully");
    return token;
  } catch (err) {
    console.log("No auth token available:", err.message);
    return null;
  }
}

/**
 * Fetch all reservations for a driver.
 * @param {string} driverId - Cognito user sub
 */
export async function fetchReservations(driverId) {
  const url = `${GET_ENDPOINT}?driver_id=${encodeURIComponent(driverId)}`;

  console.log("Fetching reservations from:", url);
  const response = await fetch(url);
  console.log("Reservations response status:", response.status);
  if (!response.ok) throw new Error(`Failed to fetch reservations: ${response.status}`);
  const data = await response.json();
  console.log("Reservations data:", data);
  return data.reservations ?? [];
}

/**
 * Create a reservation for a parking spot.
 * @param {string} driverId - Cognito user sub
 * @param {string} lotId
 * @param {string} spotId
 * @returns {Promise<Object>} Created reservation object
 */
export async function createReservation(driverId, lotId, spotId) {
  const token = await getAuthToken();
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(CREATE_ENDPOINT, {
    method: "POST",
    headers,
    body: JSON.stringify({ driverId, lotId, spotId }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || `Failed: ${response.status}`);
  return data;
}

/**
 * Create a reservation for a parking spot with custom duration.
 * @param {string} driverId - Cognito user sub
 * @param {string} lotId
 * @param {string} spotId
 * @param {number} durationMinutes - Duration in minutes
 * @returns {Promise<Object>} Created reservation object
 */
export async function createReservationWithDuration(driverId, lotId, spotId, durationMinutes) {
  const token = await getAuthToken();
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(CREATE_ENDPOINT, {
    method: "POST",
    headers,
    body: JSON.stringify({ driverId, lotId, spotId, durationMinutes }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || `Failed: ${response.status}`);
  return data;
}
