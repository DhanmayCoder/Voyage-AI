'use client';

import { useState, useEffect } from 'react';
import { Map, Navigation, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';

interface ItineraryMapProps {
  destinations: string[];
}

export function ItineraryMap({ destinations }: ItineraryMapProps) {
  const [userLocation, setUserLocation] = useState<{ lat: number, lng: number } | null>(null);
  const [tracking, setTracking] = useState(false);

  // Note: Since we don't have a Google Maps/Mapbox key, this is a stylized mock map
  // representing the real-time tracking feature.

  const toggleTracking = () => {
    if (!tracking) {
      setTracking(true);
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition((pos) => {
          setUserLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        });
      }
    } else {
      setTracking(false);
    }
  };

  return (
    <div className="glass-card overflow-hidden">
      <div className="p-4 border-b border-surface-200 dark:border-surface-700 flex items-center justify-between">
        <h3 className="font-bold flex items-center gap-2">
          <Map className="w-5 h-5 text-primary-500" /> Itinerary Map
        </h3>
        <button
          onClick={toggleTracking}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
            tracking
              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
              : 'border border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-800'
          }`}
        >
          <Navigation className="w-3.5 h-3.5" />
          {tracking ? 'Tracking Active' : 'Start Tracking'}
        </button>
      </div>

      <div className="relative w-full h-[400px] bg-surface-100 dark:bg-surface-900 overflow-hidden flex items-center justify-center">
        {/* Mock Map Background Grid */}
        <div 
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(var(--color-surface-400) 1px, transparent 1px)',
            backgroundSize: '24px 24px'
          }}
        />

        {/* Path line placeholder */}
        <svg className="absolute inset-0 w-full h-full text-primary-300 dark:text-primary-800" style={{ strokeDasharray: '4 4' }}>
          <path d="M 100 200 Q 250 50 400 200 T 700 200" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>

        {/* Destinations */}
        {destinations.map((dest, i) => (
          <motion.div
            key={i}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: i * 0.2 }}
            className="absolute flex flex-col items-center"
            style={{
              left: `${20 + (i * 25)}%`,
              top: `${40 + (i % 2 === 0 ? -15 : 15)}%`
            }}
          >
            <div className="w-8 h-8 rounded-full gradient-primary text-white flex items-center justify-center shadow-lg shadow-primary-500/30 z-10">
              {i + 1}
            </div>
            <div className="mt-2 px-3 py-1 rounded-lg bg-white/80 dark:bg-black/80 backdrop-blur-sm text-xs font-bold shadow-sm whitespace-nowrap">
              {dest}
            </div>
          </motion.div>
        ))}

        {/* User Location Pulse */}
        {tracking && userLocation && (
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

        {!tracking && (
          <div className="absolute bottom-4 right-4 max-w-xs p-3 rounded-xl bg-surface-50/90 dark:bg-surface-800/90 backdrop-blur-sm border border-surface-200 dark:border-surface-700 text-xs text-surface-500 shadow-lg">
            <p className="font-semibold text-surface-900 dark:text-surface-100 mb-1">Interactive Map</p>
            <p>This is a visualization of your journey. Enable tracking to see your real-time location relative to your itinerary.</p>
          </div>
        )}
      </div>
    </div>
  );
}
