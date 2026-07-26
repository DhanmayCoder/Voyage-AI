'use client';

import { useState, useCallback, useRef, useEffect } from 'react';

interface GeolocationState {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  heading: number | null;
  speed: number | null;
  error: string | null;
  isTracking: boolean;
  timestamp: number | null;
}

interface UseGeolocationReturn extends GeolocationState {
  startTracking: () => void;
  stopTracking: () => void;
  positionHistory: Array<{ lat: number; lng: number; timestamp: number }>;
}

export function useGeolocation(): UseGeolocationReturn {
  const [state, setState] = useState<GeolocationState>({
    latitude: null,
    longitude: null,
    accuracy: null,
    heading: null,
    speed: null,
    error: null,
    isTracking: false,
    timestamp: null,
  });

  const [positionHistory, setPositionHistory] = useState<
    Array<{ lat: number; lng: number; timestamp: number }>
  >([]);

  const watchIdRef = useRef<number | null>(null);

  const handleSuccess = useCallback((position: GeolocationPosition) => {
    const { latitude, longitude, accuracy, heading, speed } = position.coords;

    setState((prev) => ({
      ...prev,
      latitude,
      longitude,
      accuracy,
      heading,
      speed,
      error: null,
      timestamp: position.timestamp,
    }));

    setPositionHistory((prev) => {
      const entry = { lat: latitude, lng: longitude, timestamp: position.timestamp };
      // Keep last 500 points
      const next = [...prev, entry];
      return next.length > 500 ? next.slice(-500) : next;
    });
  }, []);

  const handleError = useCallback((error: GeolocationPositionError) => {
    const messages: Record<number, string> = {
      1: 'Location permission denied. Please enable location access in your browser settings.',
      2: 'Location information unavailable. Please check your GPS.',
      3: 'Location request timed out. Please try again.',
    };

    setState((prev) => ({
      ...prev,
      error: messages[error.code] || 'An unknown error occurred.',
      isTracking: false,
    }));
  }, []);

  const startTracking = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setState((prev) => ({
        ...prev,
        error: 'Geolocation is not supported by your browser.',
      }));
      return;
    }

    setState((prev) => ({ ...prev, isTracking: true, error: null }));

    // Get initial position immediately
    navigator.geolocation.getCurrentPosition(handleSuccess, handleError, {
      enableHighAccuracy: true,
      timeout: 10000,
    });

    // Start continuous watching
    watchIdRef.current = navigator.geolocation.watchPosition(
      handleSuccess,
      handleError,
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 2000,
      }
    );
  }, [handleSuccess, handleError]);

  const stopTracking = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setState((prev) => ({ ...prev, isTracking: false }));
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  return {
    ...state,
    startTracking,
    stopTracking,
    positionHistory,
  };
}
