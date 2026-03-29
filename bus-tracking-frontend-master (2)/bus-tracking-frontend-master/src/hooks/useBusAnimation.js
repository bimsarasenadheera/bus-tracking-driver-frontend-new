import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Compute the squared distance between two [lat, lng] points.
 */
function distSq(a, b) {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  return dx * dx + dy * dy;
}

/**
 * Project point P onto line segment AB. Returns the closest point on AB.
 * This is the key to snapping GPS to the nearest point on the actual road,
 * not just the nearest route vertex.
 */
function projectOntoSegment(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const lenSq = dx * dx + dy * dy;

  if (lenSq === 0) return a; // A and B are the same point

  // t is the projection parameter clamped to [0, 1]
  let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));

  return [a[0] + t * dx, a[1] + t * dy];
}

/**
 * Find the closest point on a polyline (array of [lat,lng]) to a given point.
 * Returns { point: [lat, lng], segmentIndex: number, t: number }
 */
function findNearestPointOnRoute(target, routeCoords) {
  if (!routeCoords || routeCoords.length === 0) return null;
  if (routeCoords.length === 1) {
    return { point: routeCoords[0], segmentIndex: 0, t: 0 };
  }

  let bestPoint = routeCoords[0];
  let bestDistSq = distSq(target, routeCoords[0]);
  let bestSegment = 0;
  let bestT = 0;

  for (let i = 0; i < routeCoords.length - 1; i++) {
    const projected = projectOntoSegment(target, routeCoords[i], routeCoords[i + 1]);
    const d = distSq(target, projected);

    if (d < bestDistSq) {
      bestDistSq = d;
      bestPoint = projected;
      bestSegment = i;

      // Calculate t within this segment
      const segLen = Math.sqrt(distSq(routeCoords[i], routeCoords[i + 1]));
      bestT = segLen > 0
        ? Math.sqrt(distSq(routeCoords[i], projected)) / segLen
        : 0;
    }
  }

  return { point: bestPoint, segmentIndex: bestSegment, t: bestT };
}

/**
 * Compute heading in degrees from point A to point B.
 * 0 = north, 90 = east, 180 = south, 270 = west.
 */
function computeHeading(from, to) {
  const dLat = to[0] - from[0];
  const dLng = to[1] - from[1];
  const angle = Math.atan2(dLng, dLat) * (180 / Math.PI);
  return (angle + 360) % 360;
}

/**
 * Ease-in-out cubic for smooth animation.
 */
function easeInOutCubic(t) {
  return t < 0.5
    ? 4 * t * t * t
    : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Linearly interpolate between two [lat, lng] points.
 */
function lerp(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
  ];
}

/**
 * useBusAnimation — smoothly animates a bus marker along a route polyline.
 *
 * @param {Object} options
 * @param {Array<[number,number]>} options.routeCoordinates - The OSRM road-following path
 * @param {Object|null} options.targetPosition - Latest GPS { lat, lng } or null
 * @param {boolean} options.enableSimulation - Auto-advance along route when no GPS
 * @param {number} options.simulationSpeedKmh - Speed for simulation mode (default 40)
 * @param {number} options.transitionDurationMs - Duration of smooth transition (default 1500)
 *
 * @returns {{ animatedPosition: [lat,lng]|null, heading: number, isSimulating: boolean }}
 */
export function useBusAnimation({
  routeCoordinates = [],
  targetPosition = null,
  enableSimulation = true,
  simulationSpeedKmh = 40,
  transitionDurationMs = 1500,
} = {}) {
  const [animatedPosition, setAnimatedPosition] = useState(null);
  const [heading, setHeading] = useState(0);
  const [isSimulating, setIsSimulating] = useState(false);

  // Refs for animation state (avoid re-renders during animation)
  const currentPos = useRef(null);
  const targetPos = useRef(null);
  const animStartPos = useRef(null);
  const animStartTime = useRef(null);
  const rafId = useRef(null);

  // Simulation refs
  const simIndex = useRef(0);
  const simProgress = useRef(0);
  const lastSimTime = useRef(null);

  // Store route in ref to avoid stale closures
  const routeRef = useRef(routeCoordinates);
  useEffect(() => {
    routeRef.current = routeCoordinates;
  }, [routeCoordinates]);

  // Cancel any running animation frame
  const cancelAnimation = useCallback(() => {
    if (rafId.current) {
      cancelAnimationFrame(rafId.current);
      rafId.current = null;
    }
  }, []);

  // ─── GPS-driven smooth transition ────────────────────────────────────
  useEffect(() => {
    if (!targetPosition || routeCoordinates.length < 2) return;

    const gpsPoint = [targetPosition.lat, targetPosition.lng];

    // Snap GPS point to nearest position on the road polyline
    const nearest = findNearestPointOnRoute(gpsPoint, routeCoordinates);
    if (!nearest) return;

    const snapped = nearest.point;

    // If this is the first position, jump there immediately
    if (!currentPos.current) {
      currentPos.current = snapped;
      setAnimatedPosition(snapped);
      setIsSimulating(false);
      return;
    }

    // Stop simulation mode
    setIsSimulating(false);
    lastSimTime.current = null;

    // Start smooth transition from current position to snapped position
    cancelAnimation();
    animStartPos.current = [...currentPos.current];
    targetPos.current = snapped;
    animStartTime.current = performance.now();

    // Compute heading toward the target
    if (distSq(animStartPos.current, snapped) > 0.0000001) {
      setHeading(computeHeading(animStartPos.current, snapped));
    }

    function animate(now) {
      const elapsed = now - animStartTime.current;
      const rawT = Math.min(elapsed / transitionDurationMs, 1);
      const t = easeInOutCubic(rawT);

      const pos = lerp(animStartPos.current, targetPos.current, t);
      currentPos.current = pos;
      setAnimatedPosition(pos);

      if (rawT < 1) {
        rafId.current = requestAnimationFrame(animate);
      } else {
        // Animation complete — land exactly on target
        currentPos.current = targetPos.current;
        setAnimatedPosition(targetPos.current);
        rafId.current = null;
      }
    }

    rafId.current = requestAnimationFrame(animate);

    return cancelAnimation;
  }, [targetPosition, routeCoordinates, transitionDurationMs, cancelAnimation]);

  // ─── Simulation mode ─────────────────────────────────────────────────
  useEffect(() => {
    if (!enableSimulation || routeCoordinates.length < 2) return;
    if (targetPosition) return; // Real GPS exists, don't simulate

    setIsSimulating(true);

    // Initialize simulation at route start
    if (!currentPos.current) {
      currentPos.current = routeCoordinates[0];
      setAnimatedPosition(routeCoordinates[0]);
    }

    simIndex.current = 0;
    simProgress.current = 0;
    lastSimTime.current = null;

    // Convert km/h to approximate degrees/second
    // 1 degree latitude ≈ 111km
    const speedDegPerSec = simulationSpeedKmh / (111 * 3600);

    function simulationFrame(now) {
      const route = routeRef.current;
      if (!route || route.length < 2) return;

      if (lastSimTime.current === null) {
        lastSimTime.current = now;
        rafId.current = requestAnimationFrame(simulationFrame);
        return;
      }

      const dt = (now - lastSimTime.current) / 1000; // seconds
      lastSimTime.current = now;

      let idx = simIndex.current;
      let progress = simProgress.current;

      if (idx >= route.length - 1) {
        // Reached end — loop back to start
        idx = 0;
        progress = 0;
      }

      const segStart = route[idx];
      const segEnd = route[idx + 1];
      const segLength = Math.sqrt(distSq(segStart, segEnd));

      if (segLength > 0) {
        progress += (speedDegPerSec * dt) / segLength;
      } else {
        progress = 1;
      }

      if (progress >= 1) {
        // Move to next segment
        simIndex.current = idx + 1;
        simProgress.current = 0;

        if (idx + 1 < route.length - 1) {
          currentPos.current = route[idx + 1];
          setAnimatedPosition(route[idx + 1]);
          setHeading(computeHeading(route[idx + 1], route[idx + 2] || route[idx + 1]));
        } else {
          // End of route, loop
          simIndex.current = 0;
          simProgress.current = 0;
          currentPos.current = route[0];
          setAnimatedPosition(route[0]);
        }
      } else {
        simProgress.current = progress;
        const pos = lerp(segStart, segEnd, progress);
        currentPos.current = pos;
        setAnimatedPosition(pos);
        setHeading(computeHeading(segStart, segEnd));
      }

      rafId.current = requestAnimationFrame(simulationFrame);
    }

    rafId.current = requestAnimationFrame(simulationFrame);

    return () => {
      cancelAnimation();
      lastSimTime.current = null;
    };
  }, [enableSimulation, targetPosition, routeCoordinates, simulationSpeedKmh, cancelAnimation]);

  // Cleanup on unmount
  useEffect(() => cancelAnimation, [cancelAnimation]);

  return {
    animatedPosition,
    heading,
    isSimulating,
  };
}
