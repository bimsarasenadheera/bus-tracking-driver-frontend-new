import React, { useEffect, useRef, useMemo } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import { useBusAnimation } from '../../hooks/useBusAnimation';

// ─── Custom Icons ──────────────────────────────────────────────────────

const createBusIcon = (heading = 0) =>
  L.divIcon({
    className: 'bus-marker-icon',
    html: `
      <div style="
        transform: rotate(${heading}deg);
        width: 36px;
        height: 36px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 28px;
        filter: drop-shadow(0 2px 4px rgba(0,0,0,0.4));
        transition: transform 0.3s ease;
      ">🚌</div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -20],
  });

const startIcon = L.divIcon({
  className: 'route-marker-icon',
  html: `<div style="
    width: 30px; height: 30px;
    background: #22c55e;
    border: 3px solid white;
    border-radius: 50%;
    box-shadow: 0 2px 6px rgba(0,0,0,0.3);
    display: flex; align-items: center; justify-content: center;
    font-size: 14px; color: white; font-weight: bold;
  ">S</div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 15],
  popupAnchor: [0, -18],
});

const endIcon = L.divIcon({
  className: 'route-marker-icon',
  html: `<div style="
    width: 30px; height: 30px;
    background: #ef4444;
    border: 3px solid white;
    border-radius: 50%;
    box-shadow: 0 2px 6px rgba(0,0,0,0.3);
    display: flex; align-items: center; justify-content: center;
    font-size: 14px; color: white; font-weight: bold;
  ">E</div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 15],
  popupAnchor: [0, -18],
});

// ─── FitMapToRoute ─────────────────────────────────────────────────────

function FitMapToRoute({ positions }) {
  const map = useMap();
  const hasFitted = useRef(false);

  useEffect(() => {
    if (!positions || positions.length === 0 || hasFitted.current) return;

    if (positions.length === 1) {
      map.setView(positions[0], 14);
    } else {
      const bounds = L.latLngBounds(positions);
      map.fitBounds(bounds, { padding: [40, 40] });
    }

    hasFitted.current = true;
  }, [positions, map]);

  return null;
}

// ─── AnimatedBusMarker ─────────────────────────────────────────────────

function AnimatedBusMarker({ bus, routeCoordinates }) {
  const markerRef = useRef(null);
  const iconRef = useRef(createBusIcon(0));

  // Build targetPosition from bus data (or null for simulation)
  const targetPosition = useMemo(() => {
    if (!bus) return null;
    const lat = Number(bus.lat);
    const lng = Number(bus.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng };
  }, [bus?.lat, bus?.lng]);

  const { animatedPosition, heading, isSimulating } = useBusAnimation({
    routeCoordinates,
    targetPosition,
    enableSimulation: !bus, // Simulate only when no real bus data
    simulationSpeedKmh: 40,
    transitionDurationMs: 1500,
  });

  // Update marker position and rotation without React re-render
  useEffect(() => {
    const marker = markerRef.current;
    if (!marker || !animatedPosition) return;

    marker.setLatLng(animatedPosition);

    // Update icon rotation
    const newIcon = createBusIcon(heading);
    marker.setIcon(newIcon);
  }, [animatedPosition, heading]);

  if (!animatedPosition) return null;

  const speed = bus?.speed ?? 0;
  const direction = bus?.direction ?? 'N/A';
  const status = bus?.status ?? (isSimulating ? 'Simulated' : 'Active');

  return (
    <Marker
      position={animatedPosition}
      icon={iconRef.current}
      ref={markerRef}
    >
      <Popup>
        <div style={{ minWidth: '140px' }}>
          <h4 style={{ margin: '0 0 6px', color: '#2c3e50' }}>
            {bus?.busId || '🚌 Bus (Demo)'}
          </h4>
          <p style={{ margin: '2px 0', fontSize: '13px' }}>
            <strong>Speed:</strong> {speed} km/h
          </p>
          <p style={{ margin: '2px 0', fontSize: '13px' }}>
            <strong>Direction:</strong> {direction}
          </p>
          <p style={{ margin: '2px 0', fontSize: '13px' }}>
            <strong>Status:</strong>{' '}
            <span style={{ color: isSimulating ? '#f59e0b' : '#22c55e' }}>
              {status}
            </span>
          </p>
        </div>
      </Popup>
    </Marker>
  );
}

// ─── TrackingMap (Main Export) ──────────────────────────────────────────

export default function TrackingMap({
  routeCoordinates = [],
  startPosition = null,
  endPosition = null,
  buses = [],
  selectedRoute = null,
  defaultCenter = [6.9271, 79.8612],
  routeInfo = null,
}) {
  // Use OSRM route or fall back to start+end for bounds fitting
  const fitPositions = useMemo(() => {
    if (routeCoordinates.length >= 2) return routeCoordinates;
    const pts = [];
    if (startPosition) pts.push(startPosition);
    if (endPosition) pts.push(endPosition);
    return pts;
  }, [routeCoordinates, startPosition, endPosition]);

  return (
    <div className="map-wrapper">
      <MapContainer
        center={defaultCenter}
        zoom={13}
        scrollWheelZoom={true}
        style={{ height: '450px', width: '100%', borderRadius: '12px' }}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Fit map bounds once when route loads */}
        {fitPositions.length > 0 && <FitMapToRoute positions={fitPositions} />}

        {/* Road-following route polyline */}
        {routeCoordinates.length >= 2 && (
          <Polyline
            positions={routeCoordinates}
            pathOptions={{
              color: '#3b82f6',
              weight: 5,
              opacity: 0.85,
              lineCap: 'round',
              lineJoin: 'round',
            }}
          />
        )}

        {/* Start marker */}
        {startPosition && (
          <Marker position={startPosition} icon={startIcon}>
            <Popup>
              <div>
                <h4 style={{ margin: 0, color: '#22c55e' }}>🟢 Route Start</h4>
                <p style={{ margin: '4px 0 0', fontSize: '13px' }}>
                  {selectedRoute?.start || 'Start'}
                </p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* End marker */}
        {endPosition && (
          <Marker position={endPosition} icon={endIcon}>
            <Popup>
              <div>
                <h4 style={{ margin: 0, color: '#ef4444' }}>🔴 Route End</h4>
                <p style={{ margin: '4px 0 0', fontSize: '13px' }}>
                  {selectedRoute?.end || 'End'}
                </p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Animated bus markers — one per active bus */}
        {buses.length > 0 ? (
          buses.map((bus) => (
            <AnimatedBusMarker
              key={bus.busId}
              bus={bus}
              routeCoordinates={routeCoordinates}
            />
          ))
        ) : (
          // No active buses — show simulated demo bus
          routeCoordinates.length >= 2 && (
            <AnimatedBusMarker
              bus={null}
              routeCoordinates={routeCoordinates}
            />
          )
        )}
      </MapContainer>

      {/* Route info bar */}
      {routeInfo && (
        <div style={{
          display: 'flex',
          gap: '20px',
          justifyContent: 'center',
          marginTop: '10px',
          fontSize: '14px',
          color: '#555',
        }}>
          <span>
            📏 {(routeInfo.distance / 1000).toFixed(1)} km
          </span>
          <span>
            ⏱️ {Math.round(routeInfo.duration / 60)} min
          </span>
        </div>
      )}
    </div>
  );
}
