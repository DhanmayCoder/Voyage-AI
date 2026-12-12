'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, MapPin, TrendingUp, Globe, Compass, Star, ArrowRight, Cloud } from 'lucide-react';
import api from '@/lib/api';
import { WeatherWidget } from '@/components/places/WeatherWidget';
import { InteractiveMap } from '@/components/maps/InteractiveMap';

const POPULAR_DESTINATIONS = [
  { name: 'Jaipur', country: 'India', emoji: '🏰', image: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?w=600', lat: 26.9124, lng: 75.7873 },
  { name: 'Bali', country: 'Indonesia', emoji: '🌴', image: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=600', lat: -8.3405, lng: 115.0920 },
  { name: 'Goa', country: 'India', emoji: '🏖️', image: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=600', lat: 15.2993, lng: 74.1240 },
  { name: 'Dubai', country: 'UAE', emoji: '🏙️', image: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=600', lat: 25.2048, lng: 55.2708 },
  { name: 'Maldives', country: 'Maldives', emoji: '🐠', image: 'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=600', lat: 3.2028, lng: 73.2207 },
  { name: 'Switzerland', country: 'Switzerland', emoji: '🏔️', image: 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?w=600', lat: 46.8182, lng: 8.2275 },
  { name: 'Kerala', country: 'India', emoji: '🌿', image: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=600', lat: 10.8505, lng: 76.2711 },
  { name: 'Manali', country: 'India', emoji: '⛰️', image: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=600', lat: 32.2396, lng: 77.1887 },
];

interface NearbyPlace {
  placeId: string;
  name: string;
  rating: number;
  types: string[];
  photo: string | null;
}

function DestinationsContent() {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get('search') || '';
  const [search, setSearch] = useState(initialSearch);
  const [selectedDest, setSelectedDest] = useState<typeof POPULAR_DESTINATIONS[0] | null>(null);
  const [nearbyAttractions, setNearbyAttractions] = useState<NearbyPlace[]>([]);
  const [loadingNearby, setLoadingNearby] = useState(false);

  const filteredDestinations = POPULAR_DESTINATIONS.filter(
    d => d.name.toLowerCase().includes(search.toLowerCase()) ||
         d.country.toLowerCase().includes(search.toLowerCase())
  );

  // Map markers for all destinations
  const mapMarkers = filteredDestinations.map((d) => ({
    id: d.name,
    lat: d.lat,
    lng: d.lng,
    title: `${d.emoji} ${d.name}`,
    type: 'tourist_attraction',
    info: d.country,
  }));

  // Fetch nearby attractions when a destination is selected
  const handleSelectDest = async (dest: typeof POPULAR_DESTINATIONS[0]) => {
    setSelectedDest(dest);
    setLoadingNearby(true);
    try {
      const res = await api.get<any>('/places/nearby', {
        lat: dest.lat.toString(),
        lng: dest.lng.toString(),
        type: 'tourist_attraction',
        radius: '10000',
      });
      setNearbyAttractions((res.data || []).slice(0, 4));
    } catch {
      setNearbyAttractions([]);
    }
    setLoadingNearby(false);
  };

  return (
    <div className="min-h-screen pt-20">
      {/* Hero */}
      <section className="relative py-20 overflow-hidden">
        <div className="absolute inset-0 gradient-hero" />
        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-4xl sm:text-5xl font-bold text-white font-display mb-4">
              <Globe className="inline w-10 h-10 mr-3" />
              Explore Destinations
            </h1>
            <p className="text-white/70 text-lg mb-8">Find your next adventure from our curated destinations.</p>
            
            <div className="max-w-xl mx-auto relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search destinations..."
                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/30"
                id="destinations-search-input"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Map Overview */}
      <section className="py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 mb-4">
            <Compass className="w-5 h-5 text-primary-500" />
            <h2 className="text-xl font-bold font-heading">Map Overview</h2>
          </div>
          <InteractiveMap
            markers={mapMarkers}
            center={{ lat: 20, lng: 78 }}
            zoom={3}
            height="320px"
            onMarkerClick={(marker) => {
              const dest = POPULAR_DESTINATIONS.find(d => d.name === marker.id);
              if (dest) handleSelectDest(dest);
            }}
          />
        </div>
      </section>

      {/* Popular Destinations */}
      <section className="py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 mb-8">
            <TrendingUp className="w-5 h-5 text-primary-500" />
            <h2 className="text-2xl font-bold font-heading">Popular Destinations</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredDestinations.map((dest, i) => (
              <motion.div
                key={dest.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
              >
                <div
                  className={`glass-card overflow-hidden group block cursor-pointer transition-all duration-300 ${
                    selectedDest?.name === dest.name ? 'ring-2 ring-primary-500 shadow-lg shadow-primary-500/10' : ''
                  }`}
                  onClick={() => handleSelectDest(dest)}
                >
                  <div className="relative h-56 overflow-hidden">
                    <img
                      src={dest.image}
                      alt={dest.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-white text-xl font-bold flex items-center gap-2">
                            {dest.emoji} {dest.name}
                          </p>
                          <p className="text-white/70 text-sm flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> {dest.country}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 flex items-center justify-between text-sm">
                    <Link
                      href={`/packages?search=${dest.name}`}
                      className="text-surface-500 hover:text-primary-500 transition-colors"
                      onClick={(e) => e.stopPropagation()}
                    >
                      View packages →
                    </Link>
                    <Link
                      href={`/explore?destination=${dest.name}`}
                      className="inline-flex items-center gap-1 text-primary-500 font-medium hover:text-primary-600 transition-colors text-xs"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Compass className="w-3 h-3" /> Explore on Map
                    </Link>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {filteredDestinations.length === 0 && (
            <div className="text-center py-20">
              <div className="text-6xl mb-4">🗺️</div>
              <h3 className="text-xl font-bold mb-2">No destinations found</h3>
              <p className="text-surface-500">Try a different search term.</p>
            </div>
          )}
        </div>
      </section>

      {/* Selected Destination Detail Panel */}
      <AnimatePresence>
        {selectedDest && (
          <section className="py-12 border-t border-surface-200 dark:border-surface-800">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h2 className="text-2xl font-bold font-heading">
                      {selectedDest.emoji} {selectedDest.name}
                    </h2>
                    <p className="text-surface-500">{selectedDest.country} — Weather & Top Attractions</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Link
                      href={`/explore?destination=${selectedDest.name}`}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl gradient-primary text-white text-sm font-bold shadow-lg shadow-primary-500/20 hover:shadow-primary-500/40 hover:scale-105 transition-all"
                    >
                      <Compass className="w-4 h-4" />
                      Explore on Map
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <button
                      onClick={() => setSelectedDest(null)}
                      className="text-surface-400 hover:text-surface-600 text-sm"
                    >
                      Close
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Weather */}
                  <div className="lg:col-span-1">
                    <WeatherWidget city={selectedDest.name} />
                  </div>

                  {/* Top Attractions */}
                  <div className="lg:col-span-2">
                    <h3 className="text-sm font-bold text-surface-400 mb-3 flex items-center gap-2">
                      <Star className="w-4 h-4 text-amber-500" />
                      Top Attractions
                    </h3>
                    {loadingNearby ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {[1, 2, 3, 4].map((i) => (
                          <div key={i} className="glass-card p-4 animate-pulse">
                            <div className="h-4 skeleton w-3/4 mb-2" />
                            <div className="h-3 skeleton w-1/2" />
                          </div>
                        ))}
                      </div>
                    ) : nearbyAttractions.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {nearbyAttractions.map((place) => (
                          <div key={place.placeId} className="glass-card p-4 flex items-start gap-3 group hover:ring-1 hover:ring-primary-500/30 transition-all cursor-pointer">
                            <div className="w-12 h-12 rounded-xl overflow-hidden bg-surface-200 dark:bg-surface-800 flex items-center justify-center shrink-0">
                              <img
                                src={place.photo || 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?w=300&q=80'}
                                alt={place.name}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?w=300&q=80';
                                }}
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-sm truncate">{place.name}</p>
                              {place.rating > 0 && (
                                <div className="flex items-center gap-1 mt-1">
                                  <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                                  <span className="text-xs font-bold text-amber-600 dark:text-amber-400">{place.rating}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-surface-400 text-sm">No attractions data available. Add a Google Places API key for real results.</p>
                    )}
                  </div>
                </div>
              </motion.div>
            </div>
          </section>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function DestinationsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen pt-20 flex items-center justify-center"><div className="w-8 h-8 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin" /></div>}>
      <DestinationsContent />
    </Suspense>
  );
}
