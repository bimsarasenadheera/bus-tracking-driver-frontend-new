import { useState, useEffect, useRef, useMemo } from 'react';
import { fetchOSRMRoute } from '../services/osrmService';

/**
 * Normalize a coordinate point from various formats into [lat, lng].
 */
function normalizePoint(point) {
  if (!point) return null;

  const toNum = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };

  const valid = (lat, lng) => lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;

  if (Array.isArray(point) && point.length >= 2) {
    const a = toNum(point[0]);
    const b = toNum(point[1]);
    if (a !== null && b !== null) {
      if (valid(a, b)) return [a, b];
      if (valid(b, a)) return [b, a];
    }
  } else {
    const lat = toNum(point?.lat ?? point?.latitude);
    const lng = toNum(point?.lng ?? point?.lon ?? point?.longitude);
    if (lat !== null && lng !== null && valid(lat, lng)) return [lat, lng];
  }

  return null;
}

/**
 * Build a stable string key from selectedRoute so we only re-fetch
 * when the actual route data changes, not on object reference changes.
 */
function buildRouteKey(selectedRoute) {
  if (!selectedRoute) return '';

  const parts = [
    selectedRoute.id || selectedRoute._id || '',
    selectedRoute.routeNumber || '',
  ];

  // Include first/last pathCoordinate if available to detect data changes
  const pc = selectedRoute.pathCoordinates;
  if (Array.isArray(pc) && pc.length > 0) {
    const first = pc[0];
    const last = pc[pc.length - 1];
    parts.push(`${first?.lat},${first?.lng}`);
    parts.push(`${last?.lat},${last?.lng}`);
    parts.push(String(pc.length));
  }

  return parts.join('::');
}

/**
 * useOSRMRoute — fetches a road-following route for a selectedRoute object.
 *
 * Returns:
 *  - routeCoordinates: [[lat,lng], ...] for the polyline (OSRM or fallback)
 *  - startPosition / endPosition: [lat, lng] for markers
 *  - isLoading: boolean
 *  - error: string or null
 *  - routeInfo: { distance, duration } from OSRM or null
 */
export function useOSRMRoute(selectedRoute) {
  const [routeCoordinates, setRouteCoordinates] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);

  // Track which route key we last fetched to avoid duplicate calls
  const lastFetchedKey = useRef('');

  // Stable route key — only changes when actual route data changes
  const routeKey = useMemo(() => buildRouteKey(selectedRoute), [selectedRoute]);

  // Extract and normalize path coordinates
  const rawWaypoints = useMemo(() => {
    if (!selectedRoute?.pathCoordinates) return [];
    return selectedRoute.pathCoordinates
      .map(normalizePoint)
      .filter(Boolean);
  }, [selectedRoute?.pathCoordinates]);

  // Start and end positions for markers
  const startPosition = useMemo(() => {
    if (rawWaypoints.length > 0) return rawWaypoints[0];
    return normalizePoint(selectedRoute?.startLocation);
  }, [rawWaypoints, selectedRoute?.startLocation]);

  const endPosition = useMemo(() => {
    if (rawWaypoints.length > 0) return rawWaypoints[rawWaypoints.length - 1];
    return normalizePoint(selectedRoute?.endLocation);
  }, [rawWaypoints, selectedRoute?.endLocation]);

  useEffect(() => {
    if (!routeKey || routeKey === lastFetchedKey.current) return;

    let cancelled = false;

    async function loadRoute() {
      setIsLoading(true);
      setError(null);

      // Build the best waypoints we have
      let waypoints = rawWaypoints;

      if (waypoints.length < 2) {
        // Fall back to start + end locations
        const s = normalizePoint(selectedRoute?.startLocation);
        const e = normalizePoint(selectedRoute?.endLocation);
        if (s && e) {
          waypoints = [s, e];
        }
      }

      if (waypoints.length < 2) {
        setRouteCoordinates([]);
        setIsLoading(false);
        return;
      }

      try {
        const result = await fetchOSRMRoute(waypoints);
        if (cancelled) return;

        setRouteCoordinates(result.coordinates);
        setRouteInfo({
          distance: result.distance,
          duration: result.duration,
        });
        lastFetchedKey.current = routeKey;
      } catch (err) {
        if (cancelled) return;
        console.error('OSRM route fetch failed, using fallback:', err);
        setError(err.message);
        // Fallback: use raw waypoints as direct polyline
        setRouteCoordinates(waypoints);
        lastFetchedKey.current = routeKey;
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    loadRoute();

    return () => { cancelled = true; };
  }, [routeKey, rawWaypoints, selectedRoute?.startLocation, selectedRoute?.endLocation]);

  return {
    routeCoordinates,
    startPosition,
    endPosition,
    isLoading,
    error,
    routeInfo,
  };
}
