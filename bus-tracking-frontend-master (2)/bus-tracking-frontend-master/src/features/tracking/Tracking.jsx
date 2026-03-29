import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { io } from "socket.io-client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./Tracking.css";
import logo from "../../assets/Logo.png";

import { useOSRMRoute } from "../../hooks/useOSRMRoute";
import TrackingMap from "./TrackingMap";

// Fix default Leaflet marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

const Tracking = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Stable route reference — memoized to prevent infinite re-renders
  const routeFromState = location.state?.selectedRoute;
  const selectedRoute = useMemo(() => {
    if (routeFromState) return routeFromState;
    try {
      const stored = localStorage.getItem("selectedRoute");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }, [routeFromState]);

  // Live bus data from socket
  const [buses, setBuses] = useState([]);
  const [socketLoading, setSocketLoading] = useState(false);
  const [socketError, setSocketError] = useState("");

  // OSRM road-following route
  const {
    routeCoordinates,
    startPosition,
    endPosition,
    isLoading: routeLoading,
    error: routeError,
    routeInfo,
  } = useOSRMRoute(selectedRoute);

  // ─── Socket.io: receive live bus GPS updates ───────────────────────
  useEffect(() => {
    if (!selectedRoute?.routeNumber) return;

    setSocketLoading(true);
    setSocketError("");

    const routeIdStr = String(selectedRoute.routeNumber);
    const socketUrl = `http://${window.location.hostname}:4000`;
    const socket = io(socketUrl);

    socket.on("connect", () => {
      console.log("Socket connected:", socket.id);
      socket.emit("join:route", routeIdStr);
      setSocketLoading(false);
    });

    socket.on("driver:location:update", (data) => {
      setBuses((prev) => {
        const idx = prev.findIndex((b) => b.busId === data.driverId);

        const updatedBus = {
          busId: data.driverId,
          lat: data.location.lat,
          lng: data.location.lng,
          speed: data.speed || 0,
          direction: data.heading || "N/A",
          status: "Active",
        };

        if (idx >= 0) {
          const next = [...prev];
          next[idx] = updatedBus;
          return next;
        }
        return [...prev, updatedBus];
      });
    });

    socket.on("connect_error", (err) => {
      console.error("Socket error:", err);
      setSocketError("Real-time connection failed. Reconnecting...");
    });

    return () => {
      socket.emit("leave:route", { routeId: routeIdStr });
      socket.disconnect();
    };
  }, [selectedRoute?.routeNumber]);

  const handleBack = () => {
    navigate("/routes");
  };

  const handleLogout = () => {
    localStorage.removeItem("selectedRoute");
    navigate("/");
  };

  const defaultCenter = [6.9271, 79.8612];

  return (
    <div className="page-container">
      <header className="page-header">
        <div className="header-content">
          <div className="header-logo-section">
            <img src={logo} alt="Logo" className="header-logo" />
            <h1>Real-Time Tracking</h1>
          </div>
          <div className="header-actions">
            <button onClick={handleBack} className="btn-back">Back</button>
            <button onClick={handleLogout} className="btn-logout">Logout</button>
          </div>
        </div>
      </header>

      <main className="page-content">
        <div className="content-card">
          <div className="page-icon">🚌</div>
          <h2>Track Your Bus in Real-Time</h2>
          <p>View live location of buses on the map and see their current status.</p>

          {/* Route info box */}
          {selectedRoute ? (
            <div className="route-info-box">
              <h3>Selected Route</h3>
              <p><strong>Route Name:</strong> {selectedRoute.name}</p>
              <p><strong>Start:</strong> {selectedRoute.start}</p>
              <p><strong>End:</strong> {selectedRoute.end}</p>
            </div>
          ) : (
            <div className="route-info-box">
              <p>No route selected.</p>
            </div>
          )}

          {/* Features list */}
          <div className="info-section">
            <h3>Features:</h3>
            <ul>
              <li>Live GPS tracking of all buses</li>
              <li>Real-time location updates every 30 seconds</li>
              <li>View bus speed and direction</li>
              <li>Track multiple buses simultaneously</li>
              <li>Interactive map with zoom controls</li>
            </ul>
          </div>

          {/* Status messages */}
          {socketLoading && (
            <div className="map-placeholder">
              <p>Connecting to live tracking...</p>
            </div>
          )}

          {socketError && (
            <div className="map-placeholder">
              <p>{socketError}</p>
            </div>
          )}

          {routeLoading && (
            <div className="map-placeholder">
              <p>Loading road route...</p>
            </div>
          )}

          {routeError && (
            <div className="map-placeholder" style={{ borderColor: "orange" }}>
              <p style={{ color: "orange" }}>
                ⚠️ {routeError} — showing direct path.
              </p>
            </div>
          )}

          {/* The map */}
          <TrackingMap
            routeCoordinates={routeCoordinates}
            startPosition={startPosition}
            endPosition={endPosition}
            buses={buses}
            selectedRoute={selectedRoute}
            routeInfo={routeInfo}
          />

          {!socketLoading && buses.length === 0 && selectedRoute && (
            <div className="map-placeholder">
              <p>No buses currently active on this route. Showing demo animation.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Tracking;