'use client';

import { useState, useEffect } from 'react';
import { Map, Navigation } from 'lucide-react';
import { InteractiveMap, MarkerData } from '@/components/maps/InteractiveMap';
import api from '@/lib/api';

interface ItineraryMapProps {
  destinations: string[];
}

export function ItineraryMap({ destinations }: ItineraryMapProps) {
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [tracking, setTracking] = useState(false);
  const [markers, setMarkers] = useState<MarkerData[]>([]);
  const [routePath, setRoutePath] = useState<Array<{ lat: number; lng: number }>>([]);
  const [center, setCenter] = useState<{ lat: number; lng: number } | undefined>(undefined);

  const toggleTracking = () => {
    if (!tracking) {
      setTracking(true);
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setUserLocation({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
            });
          },
          (err) => {
            console.warn('Geolocation error:', err.message);
          },
          { enableHighAccuracy: true }
        );
      }
    } else {
      setTracking(false);
    }
  };

  useEffect(() => {
    if (!destinations || destinations.length === 0) return;

    let cancelled = false;

    async function resolveDestinations() {
      const resolvedMarkers: MarkerData[] = [];
      const pathPoints: Array<{ lat: number; lng: number }> = [];

      for (let i = 0; i < destinations.length; i++) {
        const dest = destinations[i];
        if (!dest) continue;

        try {
          const res = await api.get<any>('/geocode', { address: dest });
          if (res.data && res.data.lat && res.data.lng) {
            const coords = { lat: res.data.lat, lng: res.data.lng };
            resolvedMarkers.push({
              id: `dest-${i}`,
              lat: coords.lat,
              lng: coords.lng,
              title: `Day ${i + 1}: ${dest}`,
              type: i === 0 ? 'tourist_attraction' : 'default',
              info: res.data.formattedAddress || dest,
            });
            pathPoints.push(coords);
          }
        } catch {
          // If geocoding fails, fallback gracefully
        }
      }

      if (!cancelled && resolvedMarkers.length > 0) {
        setMarkers(resolvedMarkers);
        setRoutePath(pathPoints);
        setCenter({ lat: resolvedMarkers[0].lat, lng: resolvedMarkers[0].lng });
      }
    }

    resolveDestinations();

    return () => {
      cancelled = true;
    };
  }, [destinations]);

  return (
    <div className="glass-card overflow-hidden rounded-2xl shadow-xl border border-surface-200/60 dark:border-surface-800/60">
      <div className="p-4 border-b border-surface-200 dark:border-surface-700 flex items-center justify-between bg-surface-50/50 dark:bg-surface-900/50 backdrop-blur-md">
        <h3 className="font-bold flex items-center gap-2 text-surface-900 dark:text-surface-100 text-sm sm:text-base">
          <Map className="w-5 h-5 text-primary-500" /> Day-by-Day Route Map
        </h3>
        <button
          onClick={toggleTracking}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm ${
            tracking
              ? 'bg-emerald-500 text-white shadow-emerald-500/25'
              : 'border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 text-surface-700 dark:text-surface-300 hover:bg-surface-100'
          }`}
        >
          <Navigation className={`w-3.5 h-3.5 ${tracking ? 'animate-pulse' : ''}`} />
          {tracking ? 'GPS Tracking Active' : 'Start Live GPS'}
        </button>
      </div>

      <div className="p-2 sm:p-3">
        <InteractiveMap
          markers={markers}
          center={center}
          routePath={routePath}
          showUserLocation={tracking}
          userLocation={userLocation}
          height="450px"
          showCategoryFilters={true}
        />
      </div>
    </div>
  );
}
