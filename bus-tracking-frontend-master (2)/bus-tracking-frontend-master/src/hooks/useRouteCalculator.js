import { useState } from 'react';

function formatDistance(meters) {
  const kilometers = meters / 1000;
  return `${kilometers.toFixed(1)} km`;
}

function formatDuration(seconds) {
  const totalMinutes = Math.round(seconds / 60);

  if (totalMinutes < 60) {
    return `${totalMinutes} min`;
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (minutes === 0) {
    return `${hours} hr`;
  }

  return `${hours} hr ${minutes} min`;
}

export function useRouteCalculator() {
  const [distance, setDistance] = useState('');
  const [duration, setDuration] = useState('');
  const [loading, setLoading] = useState(false);

  const clearRouteData = () => {
    setDistance('');
    setDuration('');
  };

  const calculateRouteWithCoords = async (
    toCoords,
    fromCoords,
    mapRef,
    fromLabel,
    toLabel,
    mapClickMode
  ) => {
    if (!toCoords || !fromCoords || !mapRef?.current) {
      alert('Please select both locations first.');
      return;
    }

    setLoading(true);

    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${fromCoords.lng},${fromCoords.lat};${toCoords.lng},${toCoords.lat}?overview=full&geometries=geojson`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error('Route service returned an invalid response.');
      }

      const data = await response.json();
      const route = data?.routes?.[0];

      if (!route) {
        throw new Error('No route found for the selected locations.');
      }

      const routeLayer = mapRef.current.getRouteLayer();
      routeLayer.clearLayers();

      const latLngs = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
      const polyline = window.L.polyline(latLngs, {
        color: '#0b6ef6',
        weight: 5,
        opacity: 0.85,
      }).addTo(routeLayer);

      if (!mapClickMode) {
        const fromMarker = window.L.marker([fromCoords.lat, fromCoords.lng]).addTo(routeLayer);
        const toMarker = window.L.marker([toCoords.lat, toCoords.lng]).addTo(routeLayer);

        if (fromLabel) {
          fromMarker.bindPopup(`<b>From:</b> ${fromLabel}`);
        }

        if (toLabel) {
          toMarker.bindPopup(`<b>To:</b> ${toLabel}`);
        }
      }

      const map = mapRef.current.getMapInstance();
      map.fitBounds(polyline.getBounds(), { padding: [24, 24] });

      setDistance(formatDistance(route.distance));
      setDuration(formatDuration(route.duration));
    } catch (error) {
      console.error('Failed to calculate route:', error);
      alert(error.message || 'Unable to calculate route right now. Please try again.');
      clearRouteData();
    } finally {
      setLoading(false);
    }
  };

  return {
    distance,
    duration,
    loading,
    calculateRouteWithCoords,
    clearRouteData,
  };
}
