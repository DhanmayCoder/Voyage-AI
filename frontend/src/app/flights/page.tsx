'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plane, ArrowRight, Search, Clock, ArrowRightLeft, Users, Loader2 } from 'lucide-react';
import { DatePicker } from '@/components/ui/DatePicker';
import { formatCurrency, parseDuration } from '@/lib/utils';
import api from '@/lib/api';
import toast from 'react-hot-toast';

export default function FlightsPage() {
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [departDate, setDepartDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [adults, setAdults] = useState(1);
  const [travelClass, setTravelClass] = useState('ECONOMY');
  const [flights, setFlights] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [sortBy, setSortBy] = useState('price');

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!origin || !destination || !departDate) {
      toast.error('Please fill all required fields');
      return;
    }

    setLoading(true);
    setSearched(true);
    try {
      const res = await api.post<any>('/flights/search', {
        origin: origin.toUpperCase(),
        destination: destination.toUpperCase(),
        departDate,
        returnDate: returnDate || undefined,
        adults,
        travelClass,
      });
      setFlights(res.data || []);
    } catch (error: any) {
      toast.error(error.message || 'Search failed');
      setFlights([]);
    }
    setLoading(false);
  };

  const sortedFlights = [...flights].sort((a, b) => {
    if (sortBy === 'price') return a.price - b.price;
    if (sortBy === 'duration') return (a.duration || '').localeCompare(b.duration || '');
    if (sortBy === 'stops') return a.stops - b.stops;
    return 0;
  });

  return (
    <div className="min-h-screen pt-20">
      {/* Hero */}
      <section className="relative py-16 overflow-hidden">
        <div className="absolute inset-0 gradient-hero" />
        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-4xl sm:text-5xl font-bold text-white font-display mb-4">
              <Plane className="inline w-10 h-10 mr-3" />
              Flight Search
            </h1>
            <p className="text-white/70 text-lg">Compare flights from all major airlines.</p>
          </motion.div>
        </div>
      </section>

      {/* Search Form */}
      <section className="py-8">
        <div className="mx-auto max-w-5xl px-4">
          <form onSubmit={handleSearch} className="glass-card p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
              <div>
                <label className="block text-xs font-semibold text-surface-400 mb-1">FROM</label>
                <input
                  type="text"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="DEL"
                  maxLength={3}
                  className="w-full px-4 py-3 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent font-bold text-lg uppercase focus:border-primary-500 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-400 mb-1">TO</label>
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="BOM"
                  maxLength={3}
                  className="w-full px-4 py-3 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent font-bold text-lg uppercase focus:border-primary-500 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-400 mb-1">DEPART</label>
                <DatePicker
                  value={departDate}
                  onChange={(date) => {
                    setDepartDate(date);
                    if (returnDate && date > returnDate) setReturnDate('');
                  }}
                  min={new Date().toISOString().split('T')[0]}
                  placeholder="Departure date"
                  id="flight-depart-date"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-400 mb-1">RETURN (optional)</label>
                <DatePicker
                  value={returnDate}
                  onChange={(date) => setReturnDate(date)}
                  min={departDate || new Date().toISOString().split('T')[0]}
                  placeholder="Return date"
                  id="flight-return-date"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-surface-400" />
                <select
                  value={adults}
                  onChange={(e) => setAdults(Number(e.target.value))}
                  className="px-3 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-transparent text-sm"
                >
                  {[1,2,3,4,5,6,7,8,9].map(n => <option key={n} value={n}>{n} Adult{n > 1 ? 's' : ''}</option>)}
                </select>
              </div>
              <select
                value={travelClass}
                onChange={(e) => setTravelClass(e.target.value)}
                className="px-3 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-transparent text-sm"
              >
                <option value="ECONOMY">Economy</option>
                <option value="PREMIUM_ECONOMY">Premium Economy</option>
                <option value="BUSINESS">Business</option>
                <option value="FIRST">First Class</option>
              </select>
              <button
                type="submit"
                disabled={loading}
                className="ml-auto flex items-center gap-2 px-8 py-3 rounded-xl gradient-primary text-white font-bold shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 transition-all disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                {loading ? 'Searching...' : 'Search Flights'}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Results */}
      <section className="py-8 pb-20">
        <div className="mx-auto max-w-5xl px-4">
          {searched && !loading && (
            <div className="flex items-center justify-between mb-6">
              <p className="text-surface-500">{flights.length} flights found</p>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-transparent text-sm"
              >
                <option value="price">Sort by Price</option>
                <option value="duration">Sort by Duration</option>
                <option value="stops">Sort by Stops</option>
              </select>
            </div>
          )}

          {loading ? (
            <div className="space-y-4">
              {Array(5).fill(null).map((_, i) => (
                <div key={i} className="glass-card p-6 h-28 skeleton" />
              ))}
            </div>
          ) : flights.length === 0 && searched ? (
            <div className="text-center py-20">
              <div className="text-6xl mb-4">✈️</div>
              <h3 className="text-xl font-bold mb-2">No flights found</h3>
              <p className="text-surface-500">Try different dates or airports.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {sortedFlights.map((flight, i) => (
                <motion.div
                  key={flight.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="glass-card p-6 hover:shadow-xl transition-shadow"
                >
                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    {/* Airline */}
                    <div className="text-center sm:w-24">
                      <div className="w-12 h-12 rounded-xl bg-surface-100 dark:bg-surface-800 flex items-center justify-center mx-auto mb-1">
                        <Plane className="w-6 h-6 text-primary-500" />
                      </div>
                      <p className="font-bold text-sm">{flight.airlineCode}</p>
                      <p className="text-xs text-surface-400">{flight.airline}</p>
                    </div>

                    {/* Flight Details */}
                    <div className="flex-1 flex items-center gap-4">
                      <div className="text-center">
                        <p className="text-xl font-bold">{flight.departureTime?.split('T')[1]?.slice(0,5) || '--:--'}</p>
                        <p className="text-xs text-surface-400">{origin.toUpperCase()}</p>
                      </div>
                      <div className="flex-1 flex flex-col items-center">
                        <p className="text-xs text-surface-400 mb-1">{parseDuration(flight.duration || '')}</p>
                        <div className="w-full flex items-center gap-1">
                          <div className="w-2 h-2 rounded-full bg-primary-500" />
                          <div className="flex-1 h-px bg-surface-300 dark:bg-surface-600 relative">
                            {flight.stops > 0 && (
                              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-accent-500" />
                            )}
                          </div>
                          <div className="w-2 h-2 rounded-full bg-primary-500" />
                        </div>
                        <p className="text-xs text-surface-400 mt-1">
                          {flight.stops === 0 ? 'Non-stop' : `${flight.stops} stop${flight.stops > 1 ? 's' : ''}`}
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-xl font-bold">{flight.arrivalTime?.split('T')[1]?.slice(0,5) || '--:--'}</p>
                        <p className="text-xs text-surface-400">{destination.toUpperCase()}</p>
                      </div>
                    </div>

                    {/* Price */}
                    <div className="text-center sm:text-right">
                      <p className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                        {formatCurrency(flight.price, flight.currency)}
                      </p>
                      <p className="text-xs text-surface-400">{flight.cabin?.toLowerCase()}</p>
                      {flight.seatsAvailable > 0 && flight.seatsAvailable < 10 && (
                        <p className="text-xs text-rose-500 mt-1">{flight.seatsAvailable} seats left</p>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
