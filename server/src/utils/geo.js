const EARTH_RADIUS_KM = 6371;
const toRadians = (deg) => (deg * Math.PI) / 180;

/**
 * Great-circle distance between two {lat,lng} points, in kilometers.
 */
const haversineDistanceKm = (a, b) => {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
};

/**
 * Sums point-to-point distance across an ordered list of {lat,lng} points —
 * used as the trip-distance fallback when a vehicle's odometer isn't
 * available at both ends of the trip.
 */
const sumPathDistanceKm = (points) => {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    total += haversineDistanceKm(points[i - 1], points[i]);
  }
  return total;
};

const isPointInCircle = (point, center, radiusKm) =>
  haversineDistanceKm(point, center) <= radiusKm;

/**
 * Standard ray-casting point-in-polygon test. Deliberately an in-memory
 * check rather than a MongoDB $geoWithin/2dsphere query — a company's
 * geofence count is small and bounded (tens, not millions), unlike
 * Telemetry's row count, so the indexed-spatial-query machinery that scale
 * would need isn't a problem this module actually has.
 */
const isPointInPolygon = (point, polygon) => {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const xi = polygon[i].lng;
    const yi = polygon[i].lat;
    const xj = polygon[j].lng;
    const yj = polygon[j].lat;

    const intersects =
      yi > point.lat !== yj > point.lat &&
      point.lng < ((xj - xi) * (point.lat - yi)) / (yj - yi) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
};

module.exports = {
  haversineDistanceKm,
  sumPathDistanceKm,
  isPointInCircle,
  isPointInPolygon,
};
