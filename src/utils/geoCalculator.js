/**
 * GPS Geometry & Land Measurement Calculator Utility
 * ----------------------------------------------------------------------------
 * Pure, framework-independent mathematical helpers for measuring GPS land plots.
 *
 * Follows Single Responsibility Principle & DRY:
 * - Zero Express or Mongoose dependencies (easy to unit-test and reuse).
 * - Converts base metric values (meters / sq. meters) into common units
 *   dynamically so MongoDB only needs to store minimal source-of-truth fields.
 */

const { toUnixMs } = require("./timestamp");

const EARTH_RADIUS_METERS = 6371008.8; // Mean Earth radius (WGS84 / IUGG)
const METERS_TO_FEET = 3.280839895;
const METERS_TO_MILES = 0.000621371192;
const SQ_METERS_TO_SQ_FEET = 10.7639104167;
const SQ_METERS_TO_SQ_YARDS = 1.1959900463;
const SQ_METERS_PER_ACRE = 4046.8564224;
const SQ_METERS_PER_HECTARE = 10000;
const SQ_METERS_PER_BIGHA = 1618.742569; // Gujarat / standard 0.4 acre Bigha
const SQ_METERS_PER_GUNTHA = 101.17141056; // 1/40 acre
const SQ_METERS_PER_CENT = 40.468564224; // 1/100 acre

/**
 * Converts degrees to radians.
 */
function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

/**
 * Rounds a number cleanly to a fixed number of decimal places.
 */
function roundTo(value, decimals = 2) {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Generates readable corner labels: A, B, C, ..., Z, P27, P28, ...
 */
function getPointLabel(index) {
  if (index < 26) {
    return String.fromCharCode(65 + index);
  }
  return `P${index + 1}`;
}

/**
 * Checks whether two GPS coordinates represent the exact same point.
 */
function areSamePoint(p1, p2) {
  return p1.lat === p2.lat && p1.lng === p2.lng;
}

/**
 * Removes the duplicate closing point if the caller already repeated the first
 * corner at the end of the array (e.g., [A, B, C, D, A] -> [A, B, C, D]).
 *
 * @param {Array<{ lat: number, lng: number }>} points
 * @returns {Array<{ lat: number, lng: number }>} Open list of unique polygon corners.
 */
function normalizeOpenRing(points) {
  if (points.length >= 2 && areSamePoint(points[0], points[points.length - 1])) {
    return points.slice(0, -1);
  }
  return points.slice();
}

/**
 * Converts `{ lat, lng }` corner points into a valid closed GeoJSON Polygon
 * (`[lng, lat]` order, repeating the first point at the end as required by GeoJSON).
 */
function toGeoJsonPolygon(points) {
  const openRing = normalizeOpenRing(points);
  const ring = openRing.map((p) => [p.lng, p.lat]);
  ring.push([openRing[0].lng, openRing[0].lat]); // Close polygon loop

  return {
    type: "Polygon",
    coordinates: [ring],
  };
}

/**
 * Extracts `{ lat, lng }` corner points back from a stored GeoJSON Polygon.
 */
function fromGeoJsonPolygon(geometry) {
  const ring =
    geometry &&
    Array.isArray(geometry.coordinates) &&
    Array.isArray(geometry.coordinates[0])
      ? geometry.coordinates[0]
      : [];

  return normalizeOpenRing(
    ring.map(([lng, lat]) => ({ lat, lng }))
  );
}

/**
 * Calculates the great-circle distance between two GPS points using the
 * Haversine formula (accurate for land plots worldwide).
 *
 * @returns {number} Distance in meters.
 */
function calculateHaversineDistance(p1, p2) {
  const dLat = toRadians(p2.lat - p1.lat);
  const dLng = toRadians(p2.lng - p1.lng);
  const lat1 = toRadians(p1.lat);
  const lat2 = toRadians(p2.lat);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_METERS * c;
}

/**
 * Calculates every edge segment around the closed polygon:
 * A→B, B→C, C→D, ..., last→A.
 */
function calculateSegments(openPoints) {
  const segments = [];
  const count = openPoints.length;

  for (let i = 0; i < count; i++) {
    const nextIndex = (i + 1) % count;
    const distanceMeters = calculateHaversineDistance(
      openPoints[i],
      openPoints[nextIndex]
    );

    segments.push({
      from: getPointLabel(i),
      to: getPointLabel(nextIndex),
      distanceMeters: roundTo(distanceMeters, 2),
      distanceFeet: roundTo(distanceMeters * METERS_TO_FEET, 2),
    });
  }

  return segments;
}

/**
 * Converts a total distance (perimeter) in meters into meters, ft, km, and mi.
 */
function formatTotalDistance(perimeterMeters) {
  return {
    meters: roundTo(perimeterMeters, 2),
    ft: roundTo(perimeterMeters * METERS_TO_FEET, 2),
    km: roundTo(perimeterMeters / 1000, 4),
    mi: roundTo(perimeterMeters * METERS_TO_MILES, 4),
  };
}

/**
 * Calculates polygon surface area on a sphere using the spherical excess
 * formula (works for any closed polygon — square, pentagon, irregular plot).
 *
 * @returns {number} Area in square meters.
 */
function calculateSphericalArea(openPoints) {
  const count = openPoints.length;
  if (count < 3) {
    return 0;
  }

  let total = 0;
  for (let i = 0; i < count; i++) {
    const current = openPoints[i];
    const next = openPoints[(i + 1) % count];
    total +=
      toRadians(next.lng - current.lng) *
      (2 + Math.sin(toRadians(current.lat)) + Math.sin(toRadians(next.lat)));
  }

  return Math.abs((total * EARTH_RADIUS_METERS * EARTH_RADIUS_METERS) / 2);
}

/**
 * Converts an area in square meters into all 8 supported land measurement units.
 */
function formatArea(sqMeters) {
  return {
    sqMeters: roundTo(sqMeters, 2),
    sqFeet: roundTo(sqMeters * SQ_METERS_TO_SQ_FEET, 2),
    sqYards: roundTo(sqMeters * SQ_METERS_TO_SQ_YARDS, 2),
    acres: roundTo(sqMeters / SQ_METERS_PER_ACRE, 4),
    hectares: roundTo(sqMeters / SQ_METERS_PER_HECTARE, 4),
    bigha: roundTo(sqMeters / SQ_METERS_PER_BIGHA, 4),
    guntha: roundTo(sqMeters / SQ_METERS_PER_GUNTHA, 4),
    cent: roundTo(sqMeters / SQ_METERS_PER_CENT, 4),
  };
}

/**
 * Calculates the true geometric centroid (center point) of a polygon using
 * the Shoelace formula. Shifts coordinates relative to the first vertex to
 * avoid floating-point cancellation with large latitude/longitude values.
 * Falls back to the simple vertex average if the shape is degenerate.
 */
function calculateCentroid(openPoints) {
  const count = openPoints.length;
  const origin = openPoints[0];

  let signedArea = 0;
  let centroidLng = 0;
  let centroidLat = 0;

  for (let i = 0; i < count; i++) {
    const x1 = openPoints[i].lng - origin.lng;
    const y1 = openPoints[i].lat - origin.lat;
    const next = openPoints[(i + 1) % count];
    const x2 = next.lng - origin.lng;
    const y2 = next.lat - origin.lat;
    const cross = x1 * y2 - x2 * y1;

    signedArea += cross;
    centroidLng += (x1 + x2) * cross;
    centroidLat += (y1 + y2) * cross;
  }

  signedArea *= 0.5;

  // Fallback for collinear / degenerate polygons
  if (Math.abs(signedArea) < 1e-12) {
    const avgLat = openPoints.reduce((sum, p) => sum + p.lat, 0) / count;
    const avgLng = openPoints.reduce((sum, p) => sum + p.lng, 0) / count;
    return {
      lat: roundTo(avgLat, 6),
      lng: roundTo(avgLng, 6),
    };
  }

  return {
    lat: roundTo(origin.lat + centroidLat / (6 * signedArea), 6),
    lng: roundTo(origin.lng + centroidLng / (6 * signedArea), 6),
  };
}

/**
 * Computes all measurement outputs (GeoJSON, center, segments, perimeter, area)
 * from raw `{ lat, lng }` corner points.
 */
function computeMeasurement(points) {
  const openPoints = normalizeOpenRing(points);
  const geometry = toGeoJsonPolygon(openPoints);
  const center = calculateCentroid(openPoints);
  const segments = calculateSegments(openPoints);

  const rawPerimeterMeters = openPoints.reduce((sum, current, idx) => {
    const next = openPoints[(idx + 1) % openPoints.length];
    return sum + calculateHaversineDistance(current, next);
  }, 0);
  const perimeterMeters = roundTo(rawPerimeterMeters, 2);

  const rawAreaSqMeters = calculateSphericalArea(openPoints);
  const areaSqMeters = roundTo(rawAreaSqMeters, 2);

  return {
    geometry,
    center,
    segments: openPoints.length,
    perimeterMeters,
    areaSqMeters,
    totalDistance: formatTotalDistance(perimeterMeters),
    area: formatArea(areaSqMeters),
  };
}

/**
 * Formats a persisted `measurements` (Land Area) MongoDB document into the
 * clean API response shape. Reads `segments`, `totalDistance`, and `area`
 * directly from the stored document.
 */
function formatMeasurementDocument(doc) {
  const rawNotes = doc.notes && typeof doc.notes === "object" ? doc.notes : {};

  return {
    id: doc._id,
    userId: doc.userId,
    name: doc.name,
    mode: doc.mode || "tap_points",
    preferredUnit: doc.preferredUnit || "sqMeters",
    notes: {
      ownerName: rawNotes.ownerName || "",
      surveyNumber: rawNotes.surveyNumber || "",
      text: rawNotes.text || "",
    },
    geometry: doc.geometry,
    center: doc.center,
    segments: doc.segments,
    totalDistance: doc.totalDistance,
    area: doc.area,
    createdAt: toUnixMs(doc.createdAt),
    updatedAt: toUnixMs(doc.updatedAt),
  };
}

/**
 * Formats a persisted `distance_measurements` (LineString) MongoDB document
 * into the clean API response shape.
 */
function formatDistanceMeasurementDocument(doc) {
  const rawNotes = doc.notes && typeof doc.notes === "object" ? doc.notes : {};

  return {
    id: doc._id,
    userId: doc.userId,
    name: doc.name,
    notes: {
      ownerName: rawNotes.ownerName || "",
      surveyNumber: rawNotes.surveyNumber || "",
      text: rawNotes.text || "",
    },
    geometry: doc.geometry,
    segments: doc.segments,
    totalDistance: doc.totalDistance,
    createdAt: toUnixMs(doc.createdAt),
    updatedAt: toUnixMs(doc.updatedAt),
  };
}

module.exports = {
  normalizeOpenRing,
  toGeoJsonPolygon,
  fromGeoJsonPolygon,
  calculateHaversineDistance,
  calculateSegments,
  calculateSphericalArea,
  calculateCentroid,
  formatTotalDistance,
  formatArea,
  computeMeasurement,
  formatMeasurementDocument,
  formatDistanceMeasurementDocument,
};
