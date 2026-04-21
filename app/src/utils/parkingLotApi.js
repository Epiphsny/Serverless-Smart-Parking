function parseJsonBody(body) {
  if (typeof body !== "string") {
    return body;
  }

  try {
    return JSON.parse(body);
  } catch {
    return body;
  }
}

export function extractLotCollection(payload) {
  const parsedPayload = parseJsonBody(payload);

  if (Array.isArray(parsedPayload)) {
    return parsedPayload;
  }

  if (!parsedPayload || typeof parsedPayload !== "object") {
    return [];
  }

  const collectionCandidates = [
    parsedPayload.lots,
    parsedPayload.items,
    parsedPayload.Items,
    parsedPayload.data,
    parsedPayload.results,
    parsedPayload.body,
  ];

  for (const candidate of collectionCandidates) {
    const parsedCandidate = parseJsonBody(candidate);
    if (Array.isArray(parsedCandidate)) {
      return parsedCandidate;
    }
  }

  return [];
}

export function extractLotDetails(payload) {
  const parsedPayload = parseJsonBody(payload);

  if (!parsedPayload || typeof parsedPayload !== "object" || Array.isArray(parsedPayload)) {
    return {};
  }

  const parsedBody = parseJsonBody(parsedPayload.body);
  if (parsedBody && typeof parsedBody === "object" && !Array.isArray(parsedBody)) {
    return parsedBody;
  }

  return parsedPayload;
}

export function getLotPosition(lot) {
  const latCandidates = [
    lot?.latitude,
    lot?.lat,
    lot?.coordinates?.latitude,
    lot?.coordinates?.lat,
    lot?.location?.latitude,
    lot?.location?.lat,
  ];
  const lngCandidates = [
    lot?.longitude,
    lot?.lng,
    lot?.lon,
    lot?.coordinates?.longitude,
    lot?.coordinates?.lng,
    lot?.coordinates?.lon,
    lot?.location?.longitude,
    lot?.location?.lng,
    lot?.location?.lon,
  ];

  const lat = latCandidates.find((value) => value !== undefined && value !== null && value !== "");
  const lng = lngCandidates.find((value) => value !== undefined && value !== null && value !== "");

  const normalizedLat = Number(lat);
  const normalizedLng = Number(lng);

  if (!Number.isFinite(normalizedLat) || !Number.isFinite(normalizedLng)) {
    return null;
  }

  return { lat: normalizedLat, lng: normalizedLng };
}

export function getSpotNumberDisplay(spotOrId) {
  const explicitSpotNumber =
    typeof spotOrId === "object" && spotOrId !== null
      ? spotOrId.spotNumber ?? spotOrId.number ?? spotOrId.spotNo
      : null;

  if (explicitSpotNumber !== undefined && explicitSpotNumber !== null && explicitSpotNumber !== "") {
    return String(explicitSpotNumber);
  }

  const spotId =
    typeof spotOrId === "object" && spotOrId !== null
      ? spotOrId.spotId
      : spotOrId;

  if (spotId === undefined || spotId === null || spotId === "") {
    return "";
  }

  const normalizedSpotId = String(spotId);
  const trailingDigits = normalizedSpotId.match(/(\d+)$/);

  return trailingDigits ? trailingDigits[1] : normalizedSpotId;
}
