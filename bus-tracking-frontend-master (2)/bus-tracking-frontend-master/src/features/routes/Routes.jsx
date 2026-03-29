import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './RouteMap.css';
import MapView from './map/MapView';
import { API_ENDPOINTS } from '../../config/api';

function Routes() {
  const navigate = useNavigate();
  const mapRef = useRef(null);

  const [routeNumber, setRouteNumber] = useState('');
  const [startCity, setStartCity] = useState('');
  const [endCity, setEndCity] = useState('');
  const [allRoutes, setAllRoutes] = useState([]);
  const [filterCities, setFilterCities] = useState([]);
  const [filterRouteNumbers, setFilterRouteNumbers] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchMessage, setSearchMessage] = useState('Search routes using any combination of filters.');
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [selectedRoute, setSelectedRoute] = useState(null);

  const fetchAllRoutes = async () => {
    try {
      const response = await fetch(API_ENDPOINTS.routes);

      if (!response.ok) {
        throw new Error('Failed to fetch routes from backend');
      }

      const data = await response.json();
      const fetchedRoutes = Array.isArray(data?.routes) ? data.routes : [];
      setAllRoutes(fetchedRoutes);
      return fetchedRoutes;
    } catch (error) {
      console.error('Failed to load full routes:', error);
      setAllRoutes([]);
      return [];
    }
  };

  const fetchRouteFilters = async () => {
    try {
      const response = await fetch(API_ENDPOINTS.routeFilters);

      if (!response.ok) {
        throw new Error('Failed to fetch route filters from backend');
      }

      const data = await response.json();
      setFilterCities(Array.isArray(data?.cities) ? data.cities : []);
      setFilterRouteNumbers(Array.isArray(data?.routeNumbers) ? data.routeNumbers : []);
      return true;
    } catch (error) {
      console.error('Failed to load route filters:', error);

      // Fallback for older backend instances: build filter lists from full routes payload
      try {
        const fallbackResponse = await fetch(API_ENDPOINTS.routes);

        if (!fallbackResponse.ok) {
          throw new Error('Failed to fetch routes for fallback');
        }

        const fallbackData = await fallbackResponse.json();
        const fetchedRoutes = Array.isArray(fallbackData?.routes) ? fallbackData.routes : [];
        setAllRoutes(fetchedRoutes);
      } catch (fallbackError) {
        console.error('Failed to load fallback route list:', fallbackError);
        setFilterCities([]);
        setFilterRouteNumbers([]);
      }

      return false;
    }
  };

  useEffect(() => {
    fetchRouteFilters();
    fetchAllRoutes();
  }, []);

  const cityCoordinates = useMemo(() => {
    return allRoutes.reduce((acc, route) => {
      if (!route?.startCity || !route?.startLocation) return acc;
      if (!acc[route.startCity]) {
        acc[route.startCity] = route.startLocation;
      }

      if (route?.endCity && route?.endLocation && !acc[route.endCity]) {
        acc[route.endCity] = route.endLocation;
      }

      return acc;
    }, {});
  }, [allRoutes]);

  const cityOptions = useMemo(() => {
    if (filterCities.length > 0) {
      return [...filterCities]
        .map((city) => (city == null ? '' : String(city).trim()))
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b));
    }

    const citySet = new Set();

    allRoutes.forEach((route) => {
      if (route?.startCity) {
        citySet.add(route.startCity);
      }

      if (route?.endCity) {
        citySet.add(route.endCity);
      }
    });

    return Array.from(citySet)
      .map((city) => (city == null ? '' : String(city).trim()))
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));
  }, [allRoutes, filterCities]);

  const routeNumberOptions = useMemo(() => {
    if (filterRouteNumbers.length > 0) {
      return [...filterRouteNumbers]
        .map((routeNo) => (routeNo == null ? '' : String(routeNo).trim()))
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b));
    }

    const routeSet = new Set();

    allRoutes.forEach((route) => {
      if (route?.routeNumber) {
        routeSet.add(route.routeNumber);
      }
    });

    return Array.from(routeSet)
      .map((routeNo) => (routeNo == null ? '' : String(routeNo).trim()))
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));
  }, [allRoutes, filterRouteNumbers]);

  const drawRouteOnMap = async (route) => {
    try {
      if (!mapRef.current || !window.L) {
        setSearchMessage('Map is still loading. Please try again in a moment.');
        return;
      }

      const routeLayer = mapRef.current.getRouteLayer();
      const map = mapRef.current.getMapInstance();

      if (!routeLayer || !map) {
        setSearchMessage('Map is not ready yet. Please try again.');
        return;
      }

      routeLayer.clearLayers();

      const toFiniteNumber = (value) => {
        const num = Number(value);
        return Number.isFinite(num) ? num : null;
      };

      const isValidLatLng = (lat, lng) => lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;

      const normalizePoint = (point) => {
        if (!point) return null;

        let lat = null;
        let lng = null;

        if (Array.isArray(point) && point.length >= 2) {
          // Supports both [lat, lng] and [lng, lat]
          const first = toFiniteNumber(point[0]);
          const second = toFiniteNumber(point[1]);

          if (first !== null && second !== null) {
            if (isValidLatLng(first, second)) {
              lat = first;
              lng = second;
            } else if (isValidLatLng(second, first)) {
              lat = second;
              lng = first;
            }
          }
        } else {
          lat = toFiniteNumber(point?.lat ?? point?.latitude);
          lng = toFiniteNumber(point?.lng ?? point?.lon ?? point?.longitude);
        }

        if (lat === null || lng === null || !isValidLatLng(lat, lng)) {
          return null;
        }

        return { lat, lng };
      };

      const rawPath = Array.isArray(route.pathCoordinates)
        ? route.pathCoordinates
        : Array.isArray(route?.pathCoordinates?.coordinates)
        ? route.pathCoordinates.coordinates
        : [];

      const pointsFromPath = rawPath.map(normalizePoint).filter(Boolean);

      let waypoints = pointsFromPath;
      let pointsToDraw = [];
      let roadDistanceKm = null;
      let estimatedMinutes = null;

      if (waypoints.length < 2) {
        const sourceRoute = allRoutes.find((item) => item?._id === route?._id) || route;
        const startPoint = normalizePoint(sourceRoute.startLocation || cityCoordinates[sourceRoute.startCity]);
        const endPoint = normalizePoint(sourceRoute.endLocation || cityCoordinates[sourceRoute.endCity]);

        if (startPoint && endPoint) {
           waypoints = [startPoint, endPoint];
        }
      }

      pointsToDraw = waypoints;

      if (waypoints.length >= 2) {
        try {
          // Check limits: sample to 25 waypoints max to be safe for OSRM
          // 25 waypoints is plenty to pin the route to the correct roads without causing 
          // 'NoRoute' errors from noisy off-road GPS coordinates
          let sampledWaypoints = waypoints;
          if (waypoints.length > 25) {
            const step = Math.ceil(waypoints.length / 25);
            sampledWaypoints = waypoints.filter((_, i) => i % step === 0 || i === waypoints.length - 1);
          }

          const osrmCoordsStr = sampledWaypoints.map((p) => `${p.lng},${p.lat}`).join(';');
          const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${osrmCoordsStr}?overview=full&geometries=geojson`;
          const osrmResponse = await fetch(osrmUrl);

          if (!osrmResponse.ok) {
            throw new Error('Failed to fetch road route');
          }

          const osrmData = await osrmResponse.json();
          const osrmRoute = osrmData?.routes?.[0];

          if (!osrmRoute || !Array.isArray(osrmRoute?.geometry?.coordinates)) {
            throw new Error('No road path found for selected cities');
          }

          pointsToDraw = osrmRoute.geometry.coordinates
            .map(([lng, lat]) => normalizePoint({ lat, lng }))
            .filter(Boolean);

          if (Number.isFinite(osrmRoute.distance)) {
            roadDistanceKm = osrmRoute.distance / 1000;
          }

          if (Number.isFinite(osrmRoute.duration)) {
            estimatedMinutes = Math.round(osrmRoute.duration / 60);
          }
        } catch (routeLookupError) {
          console.warn('Road route lookup failed, falling back to direct line:', routeLookupError);
          pointsToDraw = waypoints;
        }
      }

      if (pointsToDraw.length < 2) {
        setSearchMessage('Selected route has no valid coordinates/path to display on map.');
        return;
      }

      const latLngs = pointsToDraw.map((point) => [point.lat, point.lng]);

      const polyline = window.L.polyline(latLngs, {
        color: '#0b6ef6',
        weight: 5,
        opacity: 0.85,
      }).addTo(routeLayer);

      const firstPoint = pointsToDraw[0];
      const lastPoint = pointsToDraw[pointsToDraw.length - 1];

      const safeStartCity = route?.startCity == null ? '' : String(route.startCity);
      const safeEndCity = route?.endCity == null ? '' : String(route.endCity);

      window.L.marker([firstPoint.lat, firstPoint.lng])
        .addTo(routeLayer)
        .bindPopup(`<b>Route Start:</b> ${safeStartCity}`);

      window.L.marker([lastPoint.lat, lastPoint.lng])
        .addTo(routeLayer)
        .bindPopup(`<b>Route End:</b> ${safeEndCity}`);

      const bounds = polyline.getBounds();
      if (bounds && bounds.isValid && bounds.isValid()) {
        map.fitBounds(bounds, { padding: [24, 24] });
      }
      setSelectedRouteId(route._id);
      setSelectedRoute(route);

      if (roadDistanceKm !== null) {
        const etaText = estimatedMinutes === null ? '' : `, about ${estimatedMinutes} min`;
        setSearchMessage(`Route ${route.routeNumber} road path shown (${roadDistanceKm.toFixed(1)} km${etaText}).`);
      } else {
        setSearchMessage(`Route ${route.routeNumber} is shown on map.`);
      }
    } catch (error) {
      console.error('Failed to draw route on map:', error);
      setSearchMessage('Failed to render route on map. Check route coordinates in database.');
    }
  };

  const handleTrackRoute = () => {
    if (!selectedRoute) {
      alert('plese click "Show on Map" for a route first.');
      return;
    }
    const routeForTracking = {
      id: selectedRoute._id,
      routeNumber: selectedRoute.routeNumber,
      name: `Route ${selectedRoute.routeNumber}`,
      start: selectedRoute.startCity,
      end: selectedRoute.endCity,
      startLocation: selectedRoute.startLocation,
      endLocation: selectedRoute.endLocation,
      pathCoordinates: selectedRoute.pathCoordinates,
    };

    localStorage.setItem('selectedRoute', JSON.stringify(routeForTracking));

    navigate('/tracking',{
      state:{ 
        selectedRoute: routeForTracking,
       },
    });
    };

  const handleSearch = async () => {
    setSearchLoading(true);
    setSearchMessage('Searching routes...');

    try {
      const params = new URLSearchParams();

      if (routeNumber.trim()) {
        params.append('routeNumber', routeNumber.trim());
      }

      if (startCity) {
        params.append('startCity', startCity);
      }

      if (endCity) {
        params.append('endCity', endCity);
      }

      const querySuffix = params.toString() ? `?${params.toString()}` : '';
      const response = await fetch(`${API_ENDPOINTS.routes}${querySuffix}`);

      if (!response.ok) {
        throw new Error('Failed to fetch routes from backend');
      }

      const data = await response.json();
      const fetchedRoutes = Array.isArray(data?.routes) ? data.routes : [];
      setRoutes(fetchedRoutes);
      setAllRoutes(fetchedRoutes);
      setSelectedRouteId('');
      setSelectedRoute(null);

      await fetchRouteFilters();

      if (mapRef.current) {
        mapRef.current.getRouteLayer()?.clearLayers();
      }

      if (!fetchedRoutes.length) {
        setSearchMessage('No routes found for the selected filters.');
        return;
      }

      setSearchMessage(`Found ${fetchedRoutes.length} route(s). Select one to draw on map.`);
    } catch (error) {
      console.error('Failed to search routes:', error);
      setRoutes([]);
      setSearchMessage(error.message || 'Unable to search routes right now.');
    } finally {
      setSearchLoading(false);
    }
  };

  const clearSearch = () => {
    setRouteNumber('');
    setStartCity('');
    setEndCity('');
    setRoutes([]);
    setSelectedRouteId('');
    setSelectedRoute(null);
    setSearchMessage('Search routes using any combination of filters.');

    if (mapRef.current) {
      mapRef.current.clearLayers();
      mapRef.current.resetView();
    }
  };

  return (
    <div className="route-map-container">
      <div className="route-controls">
        <div className="controls-header">
          <h2 className="route-title">Route Information Search</h2>
          <button className="back-button" onClick={() => navigate('/home')}>
            Back to Home
          </button>
        </div>

        <div className="location-inputs">
          <div className="input-group">
            <label htmlFor="routeNumber">Route Number (Optional)</label>
            <select id="routeNumber" value={routeNumber} onChange={(e) => setRouteNumber(e.target.value)}>
              <option value="">Any route number</option>
              {routeNumberOptions.map((routeNo) => (
                <option key={routeNo} value={routeNo}>
                  {routeNo}
                </option>
              ))}
            </select>
          </div>

          <div className="input-group">
            <label htmlFor="startCity">Start City (Optional)</label>
            <select id="startCity" value={startCity} onChange={(e) => setStartCity(e.target.value)}>
              <option value="">Any start city</option>
              {cityOptions.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className="input-group">
            <label htmlFor="endCity">End City (Optional)</label>
            <select id="endCity" value={endCity} onChange={(e) => setEndCity(e.target.value)}>
              <option value="">Any end city</option>
              {cityOptions.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="button-group">
          <button className="find-route-button" onClick={handleSearch} disabled={searchLoading}>
            {searchLoading ? 'Searching...' : 'Search Routes'}
          </button>
          <button className="clear-button" onClick={clearSearch}>
            Clear
          </button>

          <button
            className="track-route-button"
            onClick={handleTrackRoute}
            disabled={!selectedRouteId}
          >
            Track Selected Route
          </button>
        </div>

        <div className="route-info">
          <div className="info-item">
            <span className="info-label">Status:</span>
            <span className="info-value">{searchMessage}</span>
          </div>

        {selectedRoute && (
          <div className="info-item">
            <span className="info-Label">Selected:</span>
            <span className="info-value">
              Route{selectedRoute.routeNumber}-{selectedRoute.startCity} to {selectedRoute.endCity}
            </span>
          </div>
        )}
      </div>   

        <div className="route-result-list">
          {routes.map((route) => (
            <div key={route._id} className={`route-result-card ${selectedRouteId === route._id ? 'active' : ''}`}>
              <p className="route-result-title">Route {route.routeNumber}</p>
              <p className="route-result-cities">{route.startCity} to {route.endCity}</p>
              <button className="draw-route-button" onClick={() => drawRouteOnMap(route)}>
                Show on Map
              </button>
            </div>
          ))}
        </div>
      </div>

      <MapView ref={mapRef} onMapClick={() => {}} />
    </div>
  );
}

export default Routes;