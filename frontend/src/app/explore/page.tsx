'use client';

import { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, MapPin, Hotel, Utensils, Camera, Coffee, ShoppingBag, TreePine,
  Filter, X, Compass, Navigation, Loader2, ChevronDown, Map as MapIcon,
  List, Locate, Sparkles,
} from 'lucide-react';
import api from '@/lib/api';
import { InteractiveMap } from '@/components/maps/InteractiveMap';
import { PlaceCard } from '@/components/places/PlaceCard';
import { PlaceDetailsModal } from '@/components/places/PlaceDetailsModal';
import { WeatherWidget } from '@/components/places/WeatherWidget';
import { useGeolocation } from '@/hooks/useGeolocation';
import { debounce } from '@/lib/utils';

// ── Types ──────────────────────────────────────────────
interface Place {
  placeId: string;
  name: string;
  address: string;
  rating: number;
  totalRatings: number;
  types: string[];
  photo: string | null;
  coordinates: { lat: number; lng: number };
  openNow?: boolean;
  priceLevel?: number;
}

interface GeoResult {
  lat: number;
  lng: number;
  formattedAddress: string;
}

// ── Category Filters ───────────────────────────────────
const CATEGORIES = [
  { id: 'tourist_attraction', label: 'Attractions', icon: Camera, color: 'from-indigo-500 to-purple-500' },
  { id: 'hotel', label: 'Hotels', icon: Hotel, color: 'from-emerald-500 to-teal-500' },
  { id: 'restaurant', label: 'Restaurants', icon: Utensils, color: 'from-amber-500 to-orange-500' },
  { id: 'cafe', label: 'Cafés', icon: Coffee, color: 'from-pink-500 to-rose-500' },
  { id: 'shopping_mall', label: 'Shopping', icon: ShoppingBag, color: 'from-violet-500 to-purple-500' },
  { id: 'park', label: 'Parks', icon: TreePine, color: 'from-green-500 to-emerald-500' },
];

const POPULAR_CITIES = [
  { name: 'Jaipur', emoji: '🏰' },
  { name: 'Bali', emoji: '🌴' },
  { name: 'Paris', emoji: '🗼' },
  { name: 'Dubai', emoji: '🏙️' },
  { name: 'Tokyo', emoji: '🗾' },
  { name: 'Goa', emoji: '🏖️' },
];

function ExploreContent() {
  // ── State ─────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [activeCategory, setActiveCategory] = useState('tourist_attraction');
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);
  const [center, setCenter] = useState<{ lat: number; lng: number }>({ lat: 28.6139, lng: 77.2090 });
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [activePlaceIndex, setActivePlaceIndex] = useState<number | null>(null);
  const [currentCity, setCurrentCity] = useState('New Delhi');
  const [showMap, setShowMap] = useState(true); // mobile toggle
  const [geocoding, setGeocoding] = useState(false);

  const geo = useGeolocation();
  const searchInputRef = useRef<HTMLInputElement>(null);

  // ── Geocode a city name ───────────────────────────────
  const geocodeCity = useCallback(async (city: string) => {
    setGeocoding(true);
    try {
      const res = await api.get<any>('/geocode', { address: city });
      if (res.data) {
        setCenter({ lat: res.data.lat, lng: res.data.lng });
        setCurrentCity(res.data.formattedAddress || city);
      }
    } catch {
      // Keep current center on error
    }
    setGeocoding(false);
  }, []);

  // ── Fetch places ──────────────────────────────────────
  const fetchPlaces = useCallback(async (lat: number, lng: number, type: string) => {
    setLoading(true);
    try {
      const res = await api.get<any>('/places/nearby', {
        lat: lat.toString(),
        lng: lng.toString(),
        type,
        radius: '5000',
      });
      setPlaces(res.data || []);
    } catch {
      setPlaces([]);
    }
    setLoading(false);
  }, []);

  // ── Search handler ────────────────────────────────────
  const handleSearch = useCallback(async (query: string) => {
    if (!query.trim()) return;

    setSearchQuery(query);
    setLoading(true);

    // First geocode the query to get coordinates
    try {
      const geoRes = await api.get<any>('/geocode', { address: query });
      if (geoRes.data) {
        setCenter({ lat: geoRes.data.lat, lng: geoRes.data.lng });
        setCurrentCity(geoRes.data.formattedAddress || query);
      }
    } catch {
      // Continue with text search
    }

    // Then search for places
    try {
      const res = await api.get<any>('/places/search', {
        query: `${activeCategory === 'tourist_attraction' ? 'attractions' : activeCategory} in ${query}`,
        type: activeCategory,
      });
      setPlaces(res.data || []);
    } catch {
      setPlaces([]);
    }

    setLoading(false);
  }, [activeCategory]);

  // ── Debounced search ──────────────────────────────────
  const debouncedSearch = useCallback(
    debounce((query: string) => handleSearch(query), 600),
    [handleSearch]
  );

  // ── Initial load (handle ?destination= param) ─────────
  const searchParams = useSearchParams();
  const initialDestination = searchParams.get('destination');

  useEffect(() => {
    if (initialDestination) {
      setSearchInput(initialDestination);
      handleSearch(initialDestination);
    } else {
      fetchPlaces(center.lat, center.lng, activeCategory);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Category change ───────────────────────────────────
  useEffect(() => {
    if (searchQuery) {
      handleSearch(searchQuery);
    } else {
      fetchPlaces(center.lat, center.lng, activeCategory);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCategory]);

  // ── Use my location ───────────────────────────────────
  const handleUseMyLocation = () => {
    if (geo.isTracking && geo.latitude && geo.longitude) {
      setCenter({ lat: geo.latitude, lng: geo.longitude });
      setCurrentCity('Your Location');
      fetchPlaces(geo.latitude, geo.longitude, activeCategory);
    } else {
      geo.startTracking();
    }
  };

  // Update center when geo location arrives
  useEffect(() => {
    if (geo.isTracking && geo.latitude && geo.longitude && currentCity === 'Your Location') {
      setCenter({ lat: geo.latitude, lng: geo.longitude });
      fetchPlaces(geo.latitude, geo.longitude, activeCategory);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo.latitude, geo.longitude]);

  // ── Map markers from places ───────────────────────────
  const markers = places.map((p) => {
    let type = 'default';
    if (p.types.includes('restaurant') || p.types.includes('food')) type = 'restaurant';
    else if (p.types.includes('cafe') || p.types.includes('bakery')) type = 'cafe';
    else if (p.types.includes('hotel') || p.types.includes('lodging')) type = 'hotel';
    else if (p.types.includes('tourist_attraction') || p.types.includes('point_of_interest') || p.types.includes('museum')) type = 'tourist_attraction';
    else if (p.types.includes('shopping_mall') || p.types.includes('store')) type = 'shopping';

    return {
      id: p.placeId,
      lat: p.coordinates.lat,
      lng: p.coordinates.lng,
      title: p.name,
      type,
      info: p.address,
      rating: p.rating,
      photo: p.photo,
      address: p.address,
    };
  });

  const handleQuickCity = (city: string) => {
    setSearchInput(city);
    setSearchQuery(city);
    geocodeCity(city);
    handleSearch(city);
  };

  return (
    <div className="min-h-screen pt-16 lg:pt-20">
      {/* ── Hero Search Bar ─────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 gradient-hero" />
        <div className="absolute inset-0" style={{
          backgroundImage: 'radial-gradient(circle at 30% 50%, rgba(99,102,241,0.15), transparent 50%), radial-gradient(circle at 70% 50%, rgba(168,85,247,0.1), transparent 50%)',
        }} />

        <div className="relative z-10 mx-auto max-w-5xl px-4 py-10 sm:py-14">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white/90 text-sm font-medium mb-4">
              <Compass className="w-4 h-4 text-accent-400" />
              Discover Amazing Places
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white font-display mb-3">
              Explore the World
            </h1>
            <p className="text-white/60 text-base sm:text-lg max-w-2xl mx-auto">
              Find hotels, restaurants, attractions, and more — all on an interactive map.
            </p>
          </motion.div>

          {/* Search Input */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="max-w-2xl mx-auto"
          >
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40 group-focus-within:text-white/70 transition-colors" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  debouncedSearch(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSearch(searchInput);
                }}
                placeholder="Search for a city, place, or landmark..."
                className="w-full pl-12 pr-14 py-4 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/30 focus:bg-white/15 transition-all text-base"
                id="explore-search-input"
              />
              {searchInput && (
                <button
                  onClick={() => { setSearchInput(''); setSearchQuery(''); fetchPlaces(center.lat, center.lng, activeCategory); }}
                  className="absolute right-14 top-1/2 -translate-y-1/2 p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-white/70 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => handleSearch(searchInput)}
                disabled={loading || !searchInput}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2.5 rounded-xl gradient-primary text-white shadow-lg shadow-primary-500/25 disabled:opacity-40 hover:shadow-primary-500/40 transition-all"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              </button>
            </div>

            {/* Quick City Chips */}
            <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
              <span className="text-white/40 text-xs font-medium">Popular:</span>
              {POPULAR_CITIES.map((city) => (
                <button
                  key={city.name}
                  onClick={() => handleQuickCity(city.name)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/10 text-white/80 text-xs font-medium hover:bg-white/20 hover:text-white transition-all"
                >
                  {city.emoji} {city.name}
                </button>
              ))}
              <button
                onClick={handleUseMyLocation}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-500/20 backdrop-blur-sm border border-emerald-400/20 text-emerald-300 text-xs font-medium hover:bg-emerald-500/30 transition-all"
              >
                <Locate className="w-3 h-3" />
                {geo.isTracking ? 'Using GPS...' : 'My Location'}
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Category Filters ────────────────────────────── */}
      <section className="sticky top-16 lg:top-20 z-30 glass border-b border-surface-200/50 dark:border-surface-800/50">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex items-center gap-2 py-3 overflow-x-auto scrollbar-hidden">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-300 ${
                    isActive
                      ? `bg-gradient-to-r ${cat.color} text-white shadow-lg shadow-black/10`
                      : 'text-surface-600 dark:text-surface-400 hover:bg-surface-100 dark:hover:bg-surface-800 border border-surface-200 dark:border-surface-700'
                  }`}
                  id={`explore-filter-${cat.id}`}
                >
                  <Icon className="w-4 h-4" />
                  {cat.label}
                </button>
              );
            })}

            {/* Mobile map/list toggle */}
            <div className="lg:hidden ml-auto flex items-center border border-surface-200 dark:border-surface-700 rounded-xl overflow-hidden">
              <button
                onClick={() => setShowMap(false)}
                className={`px-3 py-2 text-xs font-medium flex items-center gap-1 ${!showMap ? 'gradient-primary text-white' : 'text-surface-500'}`}
              >
                <List className="w-3.5 h-3.5" /> List
              </button>
              <button
                onClick={() => setShowMap(true)}
                className={`px-3 py-2 text-xs font-medium flex items-center gap-1 ${showMap ? 'gradient-primary text-white' : 'text-surface-500'}`}
              >
                <MapIcon className="w-3.5 h-3.5" /> Map
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Main Content: Split View ────────────────────── */}
      <section className="mx-auto max-w-7xl">
        <div className="flex flex-col lg:flex-row lg:h-[calc(100vh-13rem)]">
          {/* ── Left Panel: Places List ─────────────────── */}
          <div className={`w-full lg:w-[420px] xl:w-[460px] lg:flex-shrink-0 overflow-y-auto lg:border-r border-surface-200 dark:border-surface-800 ${showMap ? 'hidden lg:block' : 'block'}`}>
            {/* Location Header */}
            <div className="sticky top-0 z-20 glass px-4 py-3 border-b border-surface-200/50 dark:border-surface-800/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin className="w-4 h-4 text-primary-500 shrink-0" />
                  <p className="text-sm font-bold truncate">{currentCity}</p>
                </div>
                <span className="text-xs text-surface-400 shrink-0 ml-2">
                  {places.length} {places.length === 1 ? 'place' : 'places'}
                </span>
              </div>
            </div>

            {/* Weather Widget */}
            <div className="px-4 pt-4">
              <WeatherWidget city={currentCity.split(',')[0]} compact={false} />
            </div>

            {/* Place Cards */}
            <div className="p-4 space-y-4">
              {loading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="glass-card overflow-hidden animate-pulse">
                      <div className="h-40 skeleton" />
                      <div className="p-3.5 space-y-2">
                        <div className="h-4 skeleton w-3/4" />
                        <div className="h-3 skeleton w-full" />
                        <div className="h-3 skeleton w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : places.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center py-16"
                >
                  <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-surface-100 dark:bg-surface-800 flex items-center justify-center">
                    <Compass className="w-8 h-8 text-surface-400" />
                  </div>
                  <h3 className="font-bold text-lg mb-2">No places found</h3>
                  <p className="text-surface-500 text-sm max-w-xs mx-auto">
                    Try a different location or category to discover amazing places nearby.
                  </p>
                </motion.div>
              ) : (
                places.map((place, i) => (
                  <PlaceCard
                    key={place.placeId}
                    place={place}
                    index={i}
                    isActive={activePlaceIndex === i}
                    onClick={() => setSelectedPlaceId(place.placeId)}
                    onHover={() => setActivePlaceIndex(i)}
                  />
                ))
              )}
            </div>
          </div>

          {/* ── Right Panel: Interactive Map ────────────── */}
          <div className={`flex-1 relative ${!showMap ? 'hidden lg:block' : 'block'} min-h-[50vh] lg:min-h-0`}>
            <InteractiveMap
              markers={markers}
              center={center}
              zoom={13}
              userLocation={geo.latitude && geo.longitude ? { lat: geo.latitude, lng: geo.longitude } : null}
              showUserLocation={geo.isTracking}
              onMarkerClick={(marker) => setSelectedPlaceId(marker.id)}
              height="100%"
              className="h-full"
            />

            {/* Floating controls on map */}
            <div className="absolute top-4 right-4 flex flex-col gap-2 z-10">
              {/* My Location Button */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleUseMyLocation}
                className={`p-3 rounded-xl shadow-lg transition-all ${
                  geo.isTracking
                    ? 'bg-emerald-500 text-white shadow-emerald-500/30'
                    : 'bg-white dark:bg-surface-800 text-surface-700 dark:text-surface-200 shadow-black/10 hover:shadow-black/20'
                }`}
                title="Use my location"
              >
                <Navigation className={`w-5 h-5 ${geo.isTracking ? 'animate-pulse' : ''}`} />
              </motion.button>
            </div>

            {/* Compact Weather Overlay on Map */}
            <div className="absolute top-4 left-4 z-10">
              <WeatherWidget city={currentCity.split(',')[0]} compact={true} />
            </div>

            {/* Geocoding indicator */}
            {geocoding && (
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
                <div className="px-4 py-2 rounded-xl bg-white/90 dark:bg-surface-800/90 backdrop-blur-sm shadow-lg flex items-center gap-2 text-sm">
                  <Loader2 className="w-4 h-4 animate-spin text-primary-500" />
                  <span>Locating...</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── Place Details Modal ──────────────────────────── */}
      <PlaceDetailsModal
        placeId={selectedPlaceId}
        onClose={() => setSelectedPlaceId(null)}
      />
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen pt-20 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin" />
          <p className="text-sm text-surface-500 font-medium">Loading explorer...</p>
        </div>
      </div>
    }>
      <ExploreContent />
    </Suspense>
  );
}
