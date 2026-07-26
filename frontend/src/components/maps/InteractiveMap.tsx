'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useGoogleMaps } from './GoogleMapsProvider';
import { useThemeStore } from '@/stores/themeStore';
import { Map, Navigation, MapPin, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

// Dark mode map styling
const DARK_MAP_STYLES: google.maps.MapTypeStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#1a1a2e' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1a1a2e' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8892b0' }] },
  { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#2d2d44' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2d2d44' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#1a1a2e' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#3d3d5c' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0e1525' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#4e6d8c' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#222240' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#1a2e1a' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#2d2d44' }] },
];

const MARKER_COLORS: Record<string, string> = {
  hotel: '#10b981',
  restaurant: '#f59e0b',
  tourist_attraction: '#6366f1',
  cafe: '#ec4899',
  shopping: '#8b5cf6',
  default: '#3b82f6',
  user: '#22c55e',
};

interface MarkerData {
  id: string;
  lat: number;
  lng: number;
  title: string;
  type?: string;
  info?: string;
  rating?: number;
  photo?: string | null;
}

interface InteractiveMapProps {
  markers?: MarkerData[];
  center?: { lat: number; lng: number };
  zoom?: number;
  userLocation?: { lat: number; lng: number } | null;
  showUserLocation?: boolean;
  routePath?: Array<{ lat: number; lng: number }>;
  onMarkerClick?: (marker: MarkerData) => void;
  height?: string;
  className?: string;
}

export function InteractiveMap({
  markers = [],
  center,
  zoom = 12,
  userLocation,
  showUserLocation = false,
  routePath,
  onMarkerClick,
  height = '400px',
  className = '',
}: InteractiveMapProps) {
  const { isLoaded, isError, hasKey } = useGoogleMaps();
  const { resolvedTheme } = useThemeStore();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const userMarkerRef = useRef<google.maps.Marker | null>(null);
  const userAccuracyRef = useRef<google.maps.Circle | null>(null);
  const polylineRef = useRef<google.maps.Polyline | null>(null);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);
  const [mapReady, setMapReady] = useState(false);

  // Determine center
  const effectiveCenter = center ||
    (markers.length > 0 ? { lat: markers[0].lat, lng: markers[0].lng } : { lat: 28.6139, lng: 77.2090 });

  // Initialize map
  useEffect(() => {
    if (!isLoaded || !mapRef.current || mapInstanceRef.current) return;

    const map = new google.maps.Map(mapRef.current, {
      center: effectiveCenter,
      zoom,
      styles: resolvedTheme === 'dark' ? DARK_MAP_STYLES : [],
      disableDefaultUI: false,
      zoomControl: true,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: true,
      gestureHandling: 'cooperative',
    });

    mapInstanceRef.current = map;
    infoWindowRef.current = new google.maps.InfoWindow();
    setMapReady(true);

    return () => {
      mapInstanceRef.current = null;
      setMapReady(false);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded]);

  // Update map styles when theme changes
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.setOptions({
      styles: resolvedTheme === 'dark' ? DARK_MAP_STYLES : [],
    });
  }, [resolvedTheme]);

  // Update center
  useEffect(() => {
    if (!mapInstanceRef.current || !center) return;
    mapInstanceRef.current.panTo(center);
  }, [center]);

  // Update markers
  useEffect(() => {
    if (!mapInstanceRef.current || !mapReady) return;

    // Clear old markers
    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];

    const bounds = new google.maps.LatLngBounds();
    let hasValidBounds = false;

    markers.forEach((markerData) => {
      const color = MARKER_COLORS[markerData.type || 'default'] || MARKER_COLORS.default;

      const marker = new google.maps.Marker({
        position: { lat: markerData.lat, lng: markerData.lng },
        map: mapInstanceRef.current!,
        title: markerData.title,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 10,
          fillColor: color,
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
        },
        animation: google.maps.Animation.DROP,
      });

      marker.addListener('click', () => {
        if (infoWindowRef.current && mapInstanceRef.current) {
          const ratingStars = markerData.rating
            ? `<div style="color:#f59e0b;font-size:12px;">★ ${markerData.rating}</div>`
            : '';

          infoWindowRef.current.setContent(`
            <div style="padding:8px;max-width:250px;font-family:Inter,sans-serif;">
              ${markerData.photo ? `<img src="${markerData.photo}" alt="${markerData.title}" style="width:100%;height:120px;object-fit:cover;border-radius:8px;margin-bottom:8px;" />` : ''}
              <h3 style="margin:0 0 4px;font-size:14px;font-weight:700;color:#1a1a2e;">${markerData.title}</h3>
              ${ratingStars}
              ${markerData.info ? `<p style="margin:4px 0 0;font-size:12px;color:#64748b;">${markerData.info}</p>` : ''}
            </div>
          `);
          infoWindowRef.current.open(mapInstanceRef.current, marker);
        }
        onMarkerClick?.(markerData);
      });

      markersRef.current.push(marker);
      bounds.extend(new google.maps.LatLng(markerData.lat, markerData.lng));
      hasValidBounds = true;
    });

    if (hasValidBounds && markers.length > 1) {
      mapInstanceRef.current.fitBounds(bounds, { top: 50, right: 50, bottom: 50, left: 50 });
    }
  }, [markers, mapReady, onMarkerClick]);

  // User location marker
  useEffect(() => {
    if (!mapInstanceRef.current || !mapReady) return;

    if (showUserLocation && userLocation) {
      if (!userMarkerRef.current) {
        userMarkerRef.current = new google.maps.Marker({
          map: mapInstanceRef.current,
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 8,
            fillColor: MARKER_COLORS.user,
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 3,
          },
          zIndex: 999,
          title: 'Your Location',
        });

        userAccuracyRef.current = new google.maps.Circle({
          map: mapInstanceRef.current,
          fillColor: MARKER_COLORS.user,
          fillOpacity: 0.1,
          strokeColor: MARKER_COLORS.user,
          strokeOpacity: 0.3,
          strokeWeight: 1,
          radius: 100,
        });
      }

      const pos = new google.maps.LatLng(userLocation.lat, userLocation.lng);
      userMarkerRef.current.setPosition(pos);
      userAccuracyRef.current?.setCenter(pos);
    } else {
      userMarkerRef.current?.setMap(null);
      userMarkerRef.current = null;
      userAccuracyRef.current?.setMap(null);
      userAccuracyRef.current = null;
    }
  }, [userLocation, showUserLocation, mapReady]);

  // Route polyline
  useEffect(() => {
    if (!mapInstanceRef.current || !mapReady) return;

    polylineRef.current?.setMap(null);

    if (routePath && routePath.length > 1) {
      polylineRef.current = new google.maps.Polyline({
        path: routePath,
        geodesic: true,
        strokeColor: '#6366f1',
        strokeOpacity: 0.8,
        strokeWeight: 3,
        icons: [
          {
            icon: {
              path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
              scale: 3,
              strokeColor: '#6366f1',
            },
            offset: '50%',
          },
        ],
        map: mapInstanceRef.current,
      });
    }
  }, [routePath, mapReady]);

  // ── Fallback Mock Map (no API key) ────────────────────
  if (!hasKey || isError) {
    return (
      <div className={`relative w-full overflow-hidden rounded-2xl ${className}`} style={{ height }}>
        <div className="absolute inset-0 bg-surface-100 dark:bg-surface-900">
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage: 'radial-gradient(var(--color-surface-400) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />
          <svg className="absolute inset-0 w-full h-full text-primary-300 dark:text-primary-800" style={{ strokeDasharray: '4 4' }}>
            <path d="M 100 200 Q 250 50 400 200 T 700 200" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>

          {markers.map((m, i) => (
            <motion.div
              key={m.id}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: i * 0.15 }}
              className="absolute flex flex-col items-center cursor-pointer"
              style={{
                left: `${15 + (i * (70 / Math.max(markers.length, 1)))}%`,
                top: `${35 + (i % 2 === 0 ? -10 : 15)}%`,
              }}
              onClick={() => onMarkerClick?.(m)}
            >
              <div className="w-8 h-8 rounded-full gradient-primary text-white flex items-center justify-center shadow-lg shadow-primary-500/30 z-10 text-xs font-bold">
                {i + 1}
              </div>
              <div className="mt-2 px-3 py-1 rounded-lg bg-white/80 dark:bg-black/80 backdrop-blur-sm text-xs font-bold shadow-sm whitespace-nowrap">
                {m.title}
              </div>
            </motion.div>
          ))}

          {showUserLocation && userLocation && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute left-[10%] top-[60%] flex flex-col items-center"
            >
              <div className="relative">
                <div className="absolute inset-0 w-6 h-6 bg-emerald-500 rounded-full animate-ping opacity-75" />
                <div className="relative w-6 h-6 bg-emerald-500 rounded-full border-2 border-white flex items-center justify-center shadow-lg">
                  <div className="w-2 h-2 bg-white rounded-full" />
                </div>
              </div>
              <div className="mt-2 px-2 py-1 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                You are here
              </div>
            </motion.div>
          )}

          <div className="absolute bottom-4 right-4 max-w-xs p-3 rounded-xl bg-surface-50/90 dark:bg-surface-800/90 backdrop-blur-sm border border-surface-200 dark:border-surface-700 text-xs text-surface-500 shadow-lg">
            <div className="flex items-center gap-1.5 mb-1">
              <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
              <p className="font-semibold text-surface-900 dark:text-surface-100">Map Preview</p>
            </div>
            <p>Add a Google Maps API key to see the interactive map with real locations.</p>
          </div>
        </div>
      </div>
    );
  }

  // ── Loading State ─────────────────────────────────────
  if (!isLoaded) {
    return (
      <div className={`relative w-full overflow-hidden rounded-2xl bg-surface-100 dark:bg-surface-900 flex items-center justify-center ${className}`} style={{ height }}>
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin" />
          <p className="text-sm text-surface-500 font-medium">Loading map...</p>
        </div>
      </div>
    );
  }

  // ── Real Google Map ───────────────────────────────────
  return (
    <div className={`relative w-full overflow-hidden rounded-2xl ${className}`} style={{ height }}>
      <div ref={mapRef} className="w-full h-full" />
    </div>
  );
}
