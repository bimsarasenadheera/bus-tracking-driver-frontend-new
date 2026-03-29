/**
 * OSRM Service — fetches road-following routes from the public OSRM API.
 *
 * - Accepts waypoints as [[lat, lng], ...]
 * - Converts to OSRM format (lng,lat)
 * - Caches results in memory to avoid duplicate calls
 * - Returns { coordinates: [[lat,lng],...], distance (meters), duration (seconds) }
 */

const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving';
const MAX_WAYPOINTS = 25;

// Simple in-memory cache keyed by coordinate hash
const routeCache = new Map();

function buildCacheKey(waypoints) {
  // Round to 5 decimals so tiny GPS jitter doesn't bust the cache
  return waypoints
    .map(([lat, lng]) => `${lat.toFixed(5)},${lng.toFixed(5)}`)
    .join('|');
}

/**
 * Evenly sample waypoints down to `max` count, always keeping first and last.
 */
function sampleWaypoints(waypoints, max = MAX_WAYPOINTS) {
  if (waypoints.length <= max) return waypoints;

  const result = [waypoints[0]];
  const step = (waypoints.length - 1) / (max - 1);

  for (let i = 1; i < max - 1; i++) {
    result.push(waypoints[Math.round(i * step)]);
  }

  result.push(waypoints[waypoints.length - 1]);
  return result;
}

/**
 * Fetch a road-following route from OSRM.
 *
 * @param {Array<[number, number]>} waypoints — [[lat, lng], ...]
 * @returns {Promise<{ coordinates: Array<[number, number]>, distance: number, duration: number }>}
 */
export async function fetchOSRMRoute(waypoints) {
  if (!waypoints || waypoints.length < 2) {
    throw new Error('At least 2 waypoints are required');
  }

  // Check cache first
  const cacheKey = buildCacheKey(waypoints);
  if (routeCache.has(cacheKey)) {
    return routeCache.get(cacheKey);
  }

  // Sample down if too many waypoints
  const sampled = sampleWaypoints(waypoints, MAX_WAYPOINTS);

  // Convert [lat, lng] → "lng,lat" for OSRM
  const coordString = sampled
    .map(([lat, lng]) => `${lng},${lat}`)
    .join(';');

  const url = `${OSRM_BASE}/${coordString}?overview=full&geometries=geojson&steps=false`;

  const res = await fetch(url);

  if (!res.ok) {
    throw new Error(`OSRM request failed: ${res.status}`);
  }

  const data = await res.json();

  if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
    throw new Error(data.message || 'OSRM returned no routes');
  }

  const route = data.routes[0];

  // Convert OSRM [lng, lat] → Leaflet [lat, lng]
  const coordinates = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);

  const result = {
    coordinates,
    distance: route.distance,   // meters
    duration: route.duration,   // seconds
  };

  // Cache it
  routeCache.set(cacheKey, result);

  return result;
}

/**
 * Clear the route cache (useful if you need to force re-fetch)
 */
export function clearRouteCache() {
  routeCache.clear();
}
