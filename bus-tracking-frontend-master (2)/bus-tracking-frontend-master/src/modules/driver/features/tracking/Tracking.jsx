import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from 'react-router-dom';
import io from 'socket.io-client';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './Tracking.css';
import { driverService } from '../../services';
// Fix for default Leaflet marker icon rendering in React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
    iconUrl: require('leaflet/dist/images/marker-icon.png'),
    shadowUrl: require('leaflet/dist/images/marker-shadow.png')
});

// Helper component to auto-center the map when location updates
const UpdateMapCenter = ({ center }) => {
    const map = useMap();
    useEffect(() => {
        if (center) {
            map.flyTo(center, map.getZoom(), { animate: true, duration: 1 });
        }
    }, [center, map]);
    return null;
};

const Tracking = () => {
    const navigate = useNavigate();
    const socketRef = useRef(null);
    const [routeNumber, setRouteNumber] = useState(null);
    const [activeBusDetails, setActiveBusDetails] = useState(null);
    const [isTracking, setIsTracking] = useState(false);
    const [location, setLocation] = useState(null);
    const [error, setError] = useState(null);
    const [trackingStats, setTrackingStats] = useState({
        status: 'Offline',
        lastUpdate: null,
        accuracy: null
    });

    useEffect(() => {
        const driverId = localStorage.getItem('user_id');
        if (!driverId) {
            navigate('/');
        } else {
            // Fetch driver profile to get the active bus and socket room route number
            driverService.getProfile(driverId).then(res => {
                const driverData = res.driver || res;
                if (driverData.activeBus) {
                    setActiveBusDetails(driverData.activeBus);
                    setRouteNumber(driverData.activeBus.busRouteNumber);
                } else if (driverData.busRouteNumber) {
                    // Fallback to legacy field if activeBus isn't set
                    setActiveBusDetails({
                        busNumber: driverData.busNumber,
                        busRouteNumber: driverData.busRouteNumber,
                        routeStartingLocation: driverData.routeStartingLocation,
                        routeEndingLocation: driverData.routeEndingLocation
                    });
                    setRouteNumber(driverData.busRouteNumber);
                }
            }).catch(err => console.error('Failed to load driver profile:', err));
        }

        socketRef.current = io('http://localhost:4000');
        socketRef.current.on('connect', () => {
            console.log('Driver connected to tracking socket');
        });

        return () => {
            if (socketRef.current) {
                socketRef.current.disconnect();
            }
        };
    }, [navigate]);

    // Handle joining room when routeNumber populates and tracking is active
    useEffect(() => {
        if (isTracking && routeNumber && socketRef.current?.connected) {
            socketRef.current.emit("join:route", String(routeNumber));
        }
    }, [isTracking, routeNumber]);

    const handleStartTracking = () => {
        if (navigator.geolocation) {
            // Clean up any old background watcher before starting a new one
            if (window.geoWatchId) {
                navigator.geolocation.clearWatch(window.geoWatchId);
            }

            setIsTracking(true);
            setError(null);

            // Get current position
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude, accuracy } = position.coords;
                    setLocation({ latitude, longitude, accuracy });

                    setTrackingStats({
                        status: 'Online',
                        lastUpdate: new Date(),
                        accuracy: accuracy
                    });

                    // Send location to backend
                    sendLocationToServer(latitude, longitude, accuracy);
                },
                (error) => {
                    console.error('Error getting location:', error);
                    setError('Unable to get your location. Please enable location services.');
                }
            );

            // Watch position for continuous updates
            const watchId = navigator.geolocation.watchPosition(
                (position) => {
                    const { latitude, longitude, accuracy } = position.coords;
                    setLocation({ latitude, longitude, accuracy });

                    setTrackingStats(prev => ({
                        ...prev,
                        lastUpdate: new Date(),
                        accuracy: accuracy
                    }));

                    // Send each location update to server
                    sendLocationToServer(latitude, longitude, accuracy);
                },
                (error) => {
                    console.error('Watch position error:', error);
                }
            );

            // Store the watch ID for cleanup
            window.geoWatchId = watchId;
        } else {
            setError('Geolocation is not supported by your browser.');
        }
    };

    const handleStopTracking = () => {
        setIsTracking(false);
        if (window.geoWatchId) {
            navigator.geolocation.clearWatch(window.geoWatchId);
            window.geoWatchId = null; // Ensure we remove the reference too
        }

        if (socketRef.current?.connected && routeNumber) {
            socketRef.current.emit('leave:route', { routeId: String(routeNumber) });
        }

        setTrackingStats(prev => ({
            ...prev,
            status: 'Offline'
        }));

        // Tell backend that driver is no longer sharing location
        const driverId = localStorage.getItem('user_id');
        if (driverId && location) {
            driverService.updateLocation(driverId, location.longitude, location.latitude, 'offline')
                .catch(err => console.error('Error sending offline status:', err));
        }
    };

    // Auto-restart tracking UI if it was continuously running in background
    useEffect(() => {
        if (window.geoWatchId) {
            handleStartTracking();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const sendLocationToServer = async (latitude, longitude, accuracy) => {
        try {
            const driverId = localStorage.getItem('user_id');
            if (driverId) {
                // Emit real-time location to socket server for passengers
                if (socketRef.current?.connected && routeNumber) {
                    socketRef.current.emit("driver:location:update", {
                        driverId,
                        routeId: String(routeNumber),
                        lat: latitude,
                        lng: longitude,
                        speed: null,
                        heading: null,
                        timestamp: new Date().toISOString()
                    });
                }

                await driverService.updateLocation(driverId, longitude, latitude, 'on-duty');
                console.log('📍 Location sent to server:', { latitude, longitude });
            }
        } catch (error) {
            console.error('Error sending location:', error);
            // Don't show error alert for every update, just log it
        }
    };

    return (
        <div className="tracking-container">
            <header className="tracking-header">
                <h1>Location Tracking</h1>
                <button
                    onClick={() => navigate('/home')}
                    className="btn-back"
                >
                    ← Back to Home
                </button>
            </header>

            <main className="tracking-main">
                {error && <div className="error-message">{error}</div>}

                <div className="tracking-card">
                    <div className="tracking-status">
                        <div className={`status-indicator ${isTracking ? 'active' : 'inactive'}`}></div>
                        <div className="status-info">
                            <h2>Tracking Status</h2>
                            <p className="status-text">{trackingStats.status}</p>
                        </div>
                        <div className="tracking-controls">
                            {!routeNumber ? (
                                <div className="no-bus-warning">
                                    <p>⚠️ Please select an active bus from your profile to start tracking.</p>
                                    <button
                                        className="btn-go-profile"
                                        onClick={() => navigate('/profile')}
                                    >
                                        Go to Profile
                                    </button>
                                </div>
                            ) : !isTracking ? (
                                <button
                                    onClick={handleStartTracking}
                                    className="btn-start-tracking"
                                >
                                    Start Sharing Location
                                </button>
                            ) : (
                                <button
                                    onClick={handleStopTracking}
                                    className="btn-stop-tracking"
                                >
                                    Stop Sharing
                                </button>
                            )}
                        </div>
                    </div>

                    {activeBusDetails && (
                        <div className="active-bus-info">
                            <h3>Currently Driving</h3>
                            <div className="bus-info-card">
                                <span className="bus-icon">🚌</span>
                                <div className="bus-details">
                                    <div className="bus-number"><strong>{activeBusDetails.busNumber}</strong> (Route {activeBusDetails.busRouteNumber})</div>
                                    <div className="bus-route">
                                        {activeBusDetails.routeStartingLocation} → {activeBusDetails.routeEndingLocation}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {isTracking && location && (
                        <div className="location-details">
                            <h3>Current Location</h3>
                            <div className="location-grid">
                                <div className="location-item">
                                    <span className="location-label">Latitude</span>
                                    <span className="location-value">{location.latitude.toFixed(6)}</span>
                                </div>
                                <div className="location-item">
                                    <span className="location-label">Longitude</span>
                                    <span className="location-value">{location.longitude.toFixed(6)}</span>
                                </div>
                                <div className="location-item">
                                    <span className="location-label">Accuracy</span>
                                    <span className="location-value">{trackingStats.accuracy ? `${trackingStats.accuracy.toFixed(0)} m` : '--'}</span>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="tracking-stats">
                        <h3>Tracking Statistics</h3>
                        <div className="stats-grid">
                            <div className="stat-card">
                                <div className="stat-icon">🛰️</div>
                                <div className="stat-content">
                                    <span className="stat-label">Status</span>
                                    <span className="stat-value">{trackingStats.status}</span>
                                </div>
                            </div>

                            <div className="stat-card">
                                <div className="stat-icon">⏱️</div>
                                <div className="stat-content">
                                    <span className="stat-label">Last Update</span>
                                    <span className="stat-value">
                                        {trackingStats.lastUpdate
                                            ? trackingStats.lastUpdate.toLocaleTimeString()
                                            : 'Never'}
                                    </span>
                                </div>
                            </div>

                            <div className="stat-card">
                                <div className="stat-icon">📍</div>
                                <div className="stat-content">
                                    <span className="stat-label">Accuracy</span>
                                    <span className="stat-value">
                                        {trackingStats.accuracy
                                            ? `${trackingStats.accuracy.toFixed(0)} m`
                                            : '--'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="tracking-map">
                        <h3>Live Map</h3>
                        {isTracking && location ? (
                            <MapContainer
                                center={[location.latitude, location.longitude]}
                                zoom={15}
                                style={{ height: '400px', width: '100%', borderRadius: '8px', zIndex: 1 }}
                            >
                                <UpdateMapCenter center={[location.latitude, location.longitude]} />
                                <TileLayer
                                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                    attribution="&copy; OpenStreetMap contributors"
                                />
                                <Marker position={[location.latitude, location.longitude]}>
                                    <Popup>
                                        Your current location
                                    </Popup>
                                </Marker>
                            </MapContainer>
                        ) : (
                            <div className="map-placeholder">
                                <div className="map-content">
                                    <div className="map-icon">🗺️</div>
                                    <p>Start tracking to view the live map</p>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="tracking-info">
                        <h3>How It Works</h3>
                        <ul className="info-list">
                            <li>Click "Start Sharing Location" to enable real-time tracking</li>
                            <li>Your location will be updated and sent to the server continuously</li>
                            <li>Enable location services on your device for accurate tracking</li>
                            <li>Click "Stop Sharing" to disable location tracking</li>
                            <li>Location data is encrypted and secure</li>
                        </ul>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Tracking;
