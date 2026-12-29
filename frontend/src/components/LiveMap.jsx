import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export default function LiveMap({ storeLat, storeLng, destLat, destLng, driverLat, driverLng }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const driverMarkerRef = useRef(null);
  const routeLayerRef = useRef(null);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const centerLat = driverLat || storeLat || 12.9716;
    const centerLng = driverLng || storeLng || 77.5946;

    const map = L.map(mapRef.current).setView([centerLat, centerLng], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    if (storeLat && storeLng) {
      L.marker([storeLat, storeLng])
        .addTo(map)
        .bindPopup('<b>Store Pickup</b>');
    }

    if (destLat && destLng) {
      L.marker([destLat, destLng])
        .addTo(map)
        .bindPopup('<b>Customer Destination</b>');
    }

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !driverLat || !driverLng) return;

    if (driverMarkerRef.current) {
      driverMarkerRef.current.setLatLng([driverLat, driverLng]);
    } else {
      driverMarkerRef.current = L.circleMarker([driverLat, driverLng], {
        radius: 10,
        fillColor: '#16a34a',
        color: '#ffffff',
        weight: 3,
        opacity: 1,
        fillOpacity: 0.95,
      })
        .addTo(map)
        .bindPopup('<b>Delivery Partner (Live)</b>');
    }

    // Fetch OSRM route if destination is available
    if (destLat && destLng) {
      fetch(
        `https://router.project-osrm.org/route/v1/driving/${driverLng},${driverLat};${destLng},${destLat}?overview=full&geometries=geojson`
      )
        .then((r) => r.json())
        .then((data) => {
          if (data.routes && data.routes.length > 0) {
            const coords = data.routes[0].geometry.coordinates.map(([lng, lat]) => [lat, lng]);
            if (routeLayerRef.current) {
              routeLayerRef.current.setLatLngs(coords);
            } else {
              routeLayerRef.current = L.polyline(coords, { color: '#16a34a', weight: 4 }).addTo(map);
            }
          }
        })
        .catch(() => {
          // OSRM public demo server is best-effort; fallback silently
        });
    }
  }, [driverLat, driverLng, destLat, destLng]);

  return <div ref={mapRef} className="w-full h-full rounded-xl overflow-hidden" />;
}
