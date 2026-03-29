import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';

const LEAFLET_CSS_ID = 'leaflet-css-cdn';
const LEAFLET_JS_ID = 'leaflet-js-cdn';
const LEAFLET_CSS_URL = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS_URL = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
const DEFAULT_CENTER = [7.8731, 80.7718];
const DEFAULT_ZOOM = 7;

function ensureLeafletCss() {
  if (document.getElementById(LEAFLET_CSS_ID)) {
    return;
  }

  const link = document.createElement('link');
  link.id = LEAFLET_CSS_ID;
  link.rel = 'stylesheet';
  link.href = LEAFLET_CSS_URL;
  link.crossOrigin = '';
  document.head.appendChild(link);
}

function ensureLeafletScript() {
  return new Promise((resolve, reject) => {
    if (window.L) {
      resolve(window.L);
      return;
    }

    const existing = document.getElementById(LEAFLET_JS_ID);
    if (existing) {
      existing.addEventListener('load', () => resolve(window.L));
      existing.addEventListener('error', () => reject(new Error('Failed to load Leaflet script.')));
      return;
    }

    const script = document.createElement('script');
    script.id = LEAFLET_JS_ID;
    script.src = LEAFLET_JS_URL;
    script.async = true;
    script.crossOrigin = '';
    script.onload = () => resolve(window.L);
    script.onerror = () => reject(new Error('Failed to load Leaflet script.'));
    document.body.appendChild(script);
  });
}

const MapView = forwardRef(function MapView({ onMapClick }, ref) {
  const mapElementRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const routeLayerRef = useRef(null);
  const onMapClickRef = useRef(onMapClick);
  const [error, setError] = useState('');

  useEffect(() => {
    onMapClickRef.current = onMapClick;
  }, [onMapClick]);

  useEffect(() => {
    let isMounted = true;

    async function initMap() {
      try {
        ensureLeafletCss();
        const L = await ensureLeafletScript();

        if (!isMounted || !mapElementRef.current || mapInstanceRef.current) {
          return;
        }

        const map = L.map(mapElementRef.current).setView(DEFAULT_CENTER, DEFAULT_ZOOM);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap contributors',
        }).addTo(map);

        const routeLayer = L.layerGroup().addTo(map);

        if (typeof onMapClickRef.current === 'function') {
          map.on('click', (event) => {
            onMapClickRef.current?.(event.latlng);
          });
        }

        mapInstanceRef.current = map;
        routeLayerRef.current = routeLayer;
      } catch (initError) {
        setError(initError.message || 'Failed to initialize map.');
      }
    }

    initMap();

    return () => {
      isMounted = false;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      routeLayerRef.current = null;
    };
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      getRouteLayer() {
        return routeLayerRef.current;
      },
      getMapInstance() {
        return mapInstanceRef.current;
      },
      clearLayers() {
        routeLayerRef.current?.clearLayers();
      },
      resetView() {
        mapInstanceRef.current?.setView(DEFAULT_CENTER, DEFAULT_ZOOM);
      },
    }),
    []
  );

  return (
    <div className="map-wrapper">
      {error ? (
        <div className="map-note">{error}</div>
      ) : (
        <div ref={mapElementRef} className="openstreet-map" />
      )}
    </div>
  );
});

export default MapView;
