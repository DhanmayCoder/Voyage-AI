'use client';

import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { useGoogleMaps } from './GoogleMapsProvider';
import { useThemeStore } from '@/stores/themeStore';
import {
  MapPin, Navigation, Locate, ExternalLink, Star,
  Utensils, Hotel, Camera, Coffee, ShoppingBag, Layers,
  Compass, RefreshCw
} from 'lucide-react';

// Dark mode map styling for Google Maps
const DARK_MAP_STYLES: google.maps.MapTypeStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#131826' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#131826' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#94a3b8' }] },
  { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#1e293b' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1e293b' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#0f172a' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#334155' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#1e293b' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#090d16' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#475569' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#1e2235' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#13221a' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#1e293b' }] },
];

const CATEGORY_META: Record<string, { label: string; icon: string; color: string; bg: string }> = {
  restaurant: { label: 'Restaurant', icon: '🍽️', color: '#f59e0b', bg: '#fef3c7' },
  cafe: { label: 'Café', icon: '☕', color: '#ec4899', bg: '#fce7f3' },
  hotel: { label: 'Hotel', icon: '🏨', color: '#10b981', bg: '#d1fae5' },
  tourist_attraction: { label: 'Attraction', icon: '📸', color: '#6366f1', bg: '#e0e7ff' },
  shopping: { label: 'Shopping', icon: '🛍️', color: '#8b5cf6', bg: '#ede9fe' },
  default: { label: 'Location', icon: '📍', color: '#3b82f6', bg: '#dbeafe' },
  user: { label: 'You', icon: '🟢', color: '#22c55e', bg: '#dcfce7' },
};

export interface MarkerData {
  id: string;
  lat: number;
  lng: number;
  title: string;
  type?: string;
  info?: string;
  rating?: number;
  photo?: string | null;
  address?: string;
}

export interface InteractiveMapProps {
  markers?: MarkerData[];
  center?: { lat: number; lng: number };
  zoom?: number;
  userLocation?: { lat: number; lng: number } | null;
  showUserLocation?: boolean;
  routePath?: Array<{ lat: number; lng: number }>;
  onMarkerClick?: (marker: MarkerData) => void;
  height?: string;
  className?: string;
  showCategoryFilters?: boolean;
}

export function InteractiveMap({
  markers = [],
  center,
  zoom = 13,
  userLocation,
  showUserLocation = false,
  routePath,
  onMarkerClick,
  height = '420px',
  className = '',
  showCategoryFilters = false,
}: InteractiveMapProps) {
  const { isLoaded, hasKey } = useGoogleMaps();
  const { resolvedTheme } = useThemeStore();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<any[]>([]);
  const userMarkerRef = useRef<any>(null);
  const userAccuracyRef = useRef<google.maps.Circle | null>(null);
  const polylineRef = useRef<google.maps.Polyline | null>(null);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);

  const [mapReady, setMapReady] = useState(false);
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [locatingUser, setLocatingUser] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(userLocation || null);

  // Sync userLocation prop
  useEffect(() => {
    if (userLocation) setCurrentLocation(userLocation);
  }, [userLocation]);

  // Filter markers based on category
  const filteredMarkers = useMemo(() => {
    if (activeFilter === 'all') return markers;
    return markers.filter((m) => (m.type || 'default') === activeFilter);
  }, [markers, activeFilter]);

  // Determine effective map center
  const effectiveCenter = useMemo(() => {
    if (center) return center;
    if (markers.length > 0) return { lat: markers[0].lat, lng: markers[0].lng };
    return { lat: 28.6139, lng: 77.2090 }; // New Delhi default
  }, [center, markers]);

  // ── Initialize Google Map ────────────────────────────────────────────────
  useEffect(() => {
    if (!isLoaded || !mapRef.current || mapInstanceRef.current) return;

    // Use DEMO_MAP_ID to enable AdvancedMarkerElement support
    const map = new google.maps.Map(mapRef.current, {
      center: effectiveCenter,
      zoom,
      mapId: 'DEMO_MAP_ID',
      styles: resolvedTheme === 'dark' ? DARK_MAP_STYLES : [],
      disableDefaultUI: false,
      zoomControl: true,
      mapTypeControl: true,
      mapTypeControlOptions: {
        position: google.maps.ControlPosition.TOP_LEFT,
      },
      streetViewControl: true,
      fullscreenControl: true,
      gestureHandling: 'cooperative',
      cameraControl: false,
    });

    mapInstanceRef.current = map;
    infoWindowRef.current = new google.maps.InfoWindow({
      maxWidth: 320,
    });

    setMapReady(true);

    return () => {
      mapInstanceRef.current = null;
      setMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded]);

  // Dynamic Theme Styling
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.setOptions({
      styles: resolvedTheme === 'dark' ? DARK_MAP_STYLES : [],
    });
  }, [resolvedTheme]);

  // Pan to center prop
  useEffect(() => {
    if (!mapInstanceRef.current || !center) return;
    mapInstanceRef.current.panTo(center);
  }, [center]);

  // ── Render Markers (AdvancedMarkerElement with Fallback) ──────────────────
  useEffect(() => {
    if (!mapInstanceRef.current || !mapReady) return;

    // Clear old markers
    markersRef.current.forEach((m) => {
      if (typeof m.setMap === 'function') m.setMap(null);
      else if (m.map) m.map = null;
    });
    markersRef.current = [];

    const bounds = new google.maps.LatLngBounds();
    let hasValidBounds = false;

    // Check if AdvancedMarkerElement is supported in this runtime
    const AdvancedMarker = (google.maps.marker as any)?.AdvancedMarkerElement;

    filteredMarkers.forEach((markerData, idx) => {
      const meta = CATEGORY_META[markerData.type || 'default'] || CATEGORY_META.default;
      const position = { lat: markerData.lat, lng: markerData.lng };

      let marker: any;

      if (AdvancedMarker) {
        // Create custom HTML element for marker pin
        const pinEl = document.createElement('div');
        pinEl.className = 'voyage-map-pin';
        pinEl.style.cssText = `
          display: flex;
          align-items: center;
          justify-content: center;
          background: ${meta.color};
          color: white;
          width: 38px;
          height: 38px;
          border-radius: 50%;
          border: 3px solid #ffffff;
          box-shadow: 0 4px 12px rgba(0,0,0,0.35);
          cursor: pointer;
          font-size: 16px;
          transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
        `;
        pinEl.innerHTML = `<span>${meta.icon}</span>`;
        pinEl.onmouseenter = () => { pinEl.style.transform = 'scale(1.22)'; };
        pinEl.onmouseleave = () => { pinEl.style.transform = 'scale(1)'; };

        marker = new AdvancedMarker({
          map: mapInstanceRef.current,
          position,
          title: markerData.title,
          content: pinEl,
        });

        marker.addListener('click', () => handleMarkerClick(markerData, marker, position));
      } else {
        // Fallback to standard marker
        marker = new google.maps.Marker({
          position,
          map: mapInstanceRef.current!,
          title: markerData.title,
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 11,
            fillColor: meta.color,
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 2.5,
          },
          animation: google.maps.Animation.DROP,
        });

        marker.addListener('click', () => handleMarkerClick(markerData, marker, position));
      }

      markersRef.current.push(marker);
      bounds.extend(new google.maps.LatLng(position.lat, position.lng));
      hasValidBounds = true;
    });

    if (hasValidBounds && filteredMarkers.length > 1) {
      mapInstanceRef.current.fitBounds(bounds, { top: 60, right: 60, bottom: 60, left: 60 });
    }
  }, [filteredMarkers, mapReady]);

  // Marker Click Handler & InfoWindow
  const handleMarkerClick = (markerData: MarkerData, anchor: any, position: { lat: number; lng: number }) => {
    if (infoWindowRef.current && mapInstanceRef.current) {
      const meta = CATEGORY_META[markerData.type || 'default'] || CATEGORY_META.default;
      const ratingStars = markerData.rating
        ? `<div style="display:flex;align-items:center;gap:3px;color:#f59e0b;font-weight:700;font-size:12px;">
            <span>★</span> <span>${markerData.rating.toFixed(1)}</span>
           </div>`
        : '';

      const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${position.lat},${position.lng}`;

      infoWindowRef.current.setContent(`
        <div style="font-family:Inter,system-ui,sans-serif;padding:6px;max-width:280px;color:#0f172a;">
          ${markerData.photo ? `
            <img src="${markerData.photo}" alt="${markerData.title}" style="width:100%;height:130px;object-fit:cover;border-radius:10px;margin-bottom:8px;" />
          ` : ''}
          <div style="display:inline-block;padding:2px 8px;border-radius:12px;background:${meta.bg};color:${meta.color};font-size:11px;font-weight:700;margin-bottom:6px;">
            ${meta.icon} ${meta.label}
          </div>
          <h4 style="margin:0 0 4px;font-size:15px;font-weight:700;line-height:1.3;color:#0f172a;">
            ${markerData.title}
          </h4>
          ${ratingStars}
          ${markerData.address ? `
            <p style="margin:6px 0 0;font-size:12px;color:#64748b;line-height:1.4;">${markerData.address}</p>
          ` : ''}
          ${markerData.info ? `
            <p style="margin:4px 0 0;font-size:12px;color:#475569;line-height:1.4;">${markerData.info}</p>
          ` : ''}
          <div style="margin-top:10px;padding-top:8px;border-top:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;">
            <a href="${directionsUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:4px;color:#4f46e5;font-size:12px;font-weight:700;text-decoration:none;">
              🧭 Get Directions ↗
            </a>
          </div>
        </div>
      `);

      infoWindowRef.current.setPosition(position);
      infoWindowRef.current.open({
        map: mapInstanceRef.current,
        anchor: anchor.content ? anchor : undefined,
      });
    }

    onMarkerClick?.(markerData);
  };

  // ── User Geolocation Marker ──────────────────────────────────────────────
  useEffect(() => {
    if (!mapInstanceRef.current || !mapReady) return;

    if (showUserLocation && currentLocation) {
      const pos = new google.maps.LatLng(currentLocation.lat, currentLocation.lng);

      if (!userMarkerRef.current) {
        userMarkerRef.current = new google.maps.Marker({
          map: mapInstanceRef.current,
          position: pos,
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 8,
            fillColor: '#22c55e',
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 3,
          },
          zIndex: 9999,
          title: 'You are here',
        });

        userAccuracyRef.current = new google.maps.Circle({
          map: mapInstanceRef.current,
          center: pos,
          fillColor: '#22c55e',
          fillOpacity: 0.12,
          strokeColor: '#22c55e',
          strokeOpacity: 0.35,
          strokeWeight: 1,
          radius: 120,
        });
      } else {
        userMarkerRef.current.setPosition(pos);
        userAccuracyRef.current?.setCenter(pos);
      }
    } else {
      userMarkerRef.current?.setMap(null);
      userMarkerRef.current = null;
      userAccuracyRef.current?.setMap(null);
      userAccuracyRef.current = null;
    }
  }, [showUserLocation, currentLocation, mapReady]);

  // ── Route Polyline (Day-by-Day travel path) ────────────────────────────────
  useEffect(() => {
    if (!mapInstanceRef.current || !mapReady) return;

    if (polylineRef.current) {
      polylineRef.current.setMap(null);
      polylineRef.current = null;
    }

    if (routePath && routePath.length > 1) {
      polylineRef.current = new google.maps.Polyline({
        path: routePath,
        geodesic: true,
        strokeColor: '#4f46e5',
        strokeOpacity: 0.85,
        strokeWeight: 4,
        icons: [
          {
            icon: {
              path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
              scale: 3,
              strokeColor: '#4f46e5',
              fillColor: '#6366f1',
              fillOpacity: 1,
            },
            offset: '50%',
            repeat: '100px',
          },
        ],
        map: mapInstanceRef.current,
      });

      // Fit bounds to polyline
      const pathBounds = new google.maps.LatLngBounds();
      routePath.forEach((pt) => pathBounds.extend(new google.maps.LatLng(pt.lat, pt.lng)));
      mapInstanceRef.current.fitBounds(pathBounds, 60);
    }
  }, [routePath, mapReady]);

  // ── "Locate Me" Button Handler ───────────────────────────────────────────
  const handleLocateMe = useCallback(() => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    setLocatingUser(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCurrentLocation(coords);
        setLocatingUser(false);
        if (mapInstanceRef.current) {
          mapInstanceRef.current.panTo(coords);
          mapInstanceRef.current.setZoom(15);
        }
      },
      (err) => {
        setLocatingUser(false);
        console.warn('Geolocation failed:', err.message);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  // ── Recenter Map ─────────────────────────────────────────────────────────
  const handleRecenter = useCallback(() => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.panTo(effectiveCenter);
      mapInstanceRef.current.setZoom(zoom);
    }
  }, [effectiveCenter, zoom]);

  // ── Key Missing Notice ───────────────────────────────────────────────────
  if (!hasKey) {
    return (
      <div
        className={`relative w-full overflow-hidden rounded-2xl border border-surface-200 dark:border-surface-800 bg-surface-100 dark:bg-surface-900 ${className}`}
        style={{ height }}
      >
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(var(--color-surface-400) 1.5px, transparent 1.5px)',
            backgroundSize: '24px 24px',
          }}
        />

        {/* Mock pins */}
        {markers.slice(0, 5).map((m, i) => (
          <div
            key={m.id || i}
            className="absolute flex flex-col items-center cursor-pointer transition-transform hover:scale-110"
            style={{
              left: `${18 + (i * 16)}%`,
              top: `${35 + (i % 2 === 0 ? -12 : 12)}%`,
            }}
            onClick={() => onMarkerClick?.(m)}
          >
            <div className="w-9 h-9 rounded-full bg-primary-600 text-white flex items-center justify-center shadow-lg shadow-primary-500/30 text-sm font-bold border-2 border-white">
              {CATEGORY_META[m.type || 'default']?.icon || (i + 1)}
            </div>
            <div className="mt-1 px-2.5 py-1 rounded-md bg-white/95 dark:bg-surface-900/95 backdrop-blur-sm text-xs font-bold text-surface-900 dark:text-surface-100 shadow-sm border border-surface-200 dark:border-surface-700 whitespace-nowrap">
              {m.title}
            </div>
          </div>
        ))}

        {/* Prompt banner */}
        <div className="absolute inset-0 flex items-center justify-center p-6 bg-surface-900/40 backdrop-blur-[2px]">
          <div className="max-w-md p-6 rounded-2xl bg-surface-50/95 dark:bg-surface-900/95 border border-surface-200 dark:border-surface-700 shadow-2xl text-center">
            <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-primary-100 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400 flex items-center justify-center">
              <Compass className="w-6 h-6 animate-spin-slow" />
            </div>
            <h3 className="text-lg font-bold text-surface-900 dark:text-surface-50 mb-1">
              Google Maps Ready
            </h3>
            <p className="text-xs text-surface-600 dark:text-surface-300 mb-4 leading-relaxed">
              Add your Google Maps API key or free <strong>Maps Demo Key</strong> in <code className="px-1.5 py-0.5 rounded bg-surface-200 dark:bg-surface-800 text-primary-600 font-mono text-[11px]">.env</code> to activate live interactive satellite, street view, restaurants, and turn-by-turn routes!
            </p>
            <div className="flex items-center justify-center gap-2 text-[11px] text-surface-500">
              <span>{markers.length} places pinned</span>
              <span>•</span>
              <span>Coordinates ready</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Loading state ────────────────────────────────────────────────────────
  if (!isLoaded) {
    return (
      <div
        className={`relative w-full overflow-hidden rounded-2xl bg-surface-100 dark:bg-surface-900 flex items-center justify-center ${className}`}
        style={{ height }}
      >
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
          <p className="text-xs text-surface-500 font-semibold uppercase tracking-wider">Loading Google Maps...</p>
        </div>
      </div>
    );
  }

  // ── Live Google Map Render ───────────────────────────────────────────────
  return (
    <div className={`relative w-full overflow-hidden rounded-2xl shadow-lg border border-surface-200/60 dark:border-surface-800/60 ${className}`} style={{ height }}>
      {/* Category Filter Pills (if enabled) */}
      {showCategoryFilters && (
        <div className="absolute top-3 left-3 z-10 flex flex-wrap gap-1.5 max-w-[80%]">
          {[
            { id: 'all', label: 'All Places', icon: '📍' },
            { id: 'restaurant', label: 'Restaurants', icon: '🍽️' },
            { id: 'tourist_attraction', label: 'Attractions', icon: '📸' },
            { id: 'hotel', label: 'Hotels', icon: '🏨' },
            { id: 'cafe', label: 'Cafés', icon: '☕' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveFilter(cat.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 shadow-md backdrop-blur-md ${
                activeFilter === cat.id
                  ? 'bg-primary-600 text-white shadow-primary-500/25'
                  : 'bg-white/90 dark:bg-surface-900/90 text-surface-700 dark:text-surface-200 hover:bg-white border border-surface-200/50 dark:border-surface-700/50'
              }`}
            >
              <span>{cat.icon}</span>
              <span>{cat.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Floating Map Controls */}
      <div className="absolute bottom-4 right-4 z-10 flex flex-col gap-2">
        <button
          onClick={handleLocateMe}
          title="Locate Me"
          className="w-10 h-10 rounded-xl bg-white/95 dark:bg-surface-900/95 border border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-200 shadow-xl flex items-center justify-center hover:bg-surface-50 hover:text-primary-600 transition-colors"
        >
          <Locate className={`w-5 h-5 ${locatingUser ? 'animate-spin text-emerald-500' : ''}`} />
        </button>
        <button
          onClick={handleRecenter}
          title="Recenter Map"
          className="w-10 h-10 rounded-xl bg-white/95 dark:bg-surface-900/95 border border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-200 shadow-xl flex items-center justify-center hover:bg-surface-50 hover:text-primary-600 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Google Map Container Element */}
      <div ref={mapRef} className="w-full h-full" />
    </div>
  );
}
