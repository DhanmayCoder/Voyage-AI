'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

interface GoogleMapsContextType {
  isLoaded: boolean;
  isError: boolean;
  hasKey: boolean;
}

const GoogleMapsContext = createContext<GoogleMapsContextType>({
  isLoaded: false,
  isError: false,
  hasKey: false,
});

export function useGoogleMaps() {
  return useContext(GoogleMapsContext);
}

interface GoogleMapsProviderProps {
  children: ReactNode;
}

export function GoogleMapsProvider({ children }: GoogleMapsProviderProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isError, setIsError] = useState(false);

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY || '';
  const hasKey = apiKey.length > 0;

  useEffect(() => {
    if (!hasKey) {
      return;
    }

    // If already loaded (e.g., hot reload), skip
    if (typeof window !== 'undefined' && window.google?.maps) {
      setIsLoaded(true);
      return;
    }

    let cancelled = false;

    async function loadMaps() {
      try {
        const { Loader } = await import('@googlemaps/js-api-loader');
        const loader = new Loader({
          apiKey,
          version: 'weekly',
          libraries: ['places', 'geometry', 'marker'],
        });

        await loader.importLibrary('maps');
        await loader.importLibrary('places');

        if (!cancelled) {
          setIsLoaded(true);
        }
      } catch (err) {
        console.error('Failed to load Google Maps:', err);
        if (!cancelled) {
          setIsError(true);
        }
      }
    }

    loadMaps();

    return () => {
      cancelled = true;
    };
  }, [apiKey, hasKey]);

  return (
    <GoogleMapsContext.Provider value={{ isLoaded, isError, hasKey }}>
      {children}
    </GoogleMapsContext.Provider>
  );
}
