'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, MapPin, Calendar, DollarSign, Heart, Users as UsersIcon,
  ChevronRight, ChevronLeft, Loader2, Clock, Utensils, Hotel, Map,
  Download, Share2, Save, Sun, Coffee, Moon as MoonIcon, Search,
} from 'lucide-react';
import { TRAVEL_INTERESTS, TRAVEL_STYLES } from '@/lib/constants';
import { formatCurrency, debounce } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { DraggableItinerary } from '@/components/planner/DraggableItinerary';
import { ExportPDF } from '@/components/planner/ExportPDF';
import { PlannerChat } from '@/components/planner/PlannerChat';
import { InteractiveMap } from '@/components/maps/InteractiveMap';
import { WeatherWidget } from '@/components/places/WeatherWidget';

const STEPS = ['Destination', 'Duration', 'Budget', 'Interests', 'Style'];

export default function PlannerPage() {
  const [step, setStep] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const { isAuthenticated } = useAuthStore();

  // Form state
  const [destination, setDestination] = useState('');
  const [duration, setDuration] = useState(5);
  const [budget, setBudget] = useState(50000);
  const [interests, setInterests] = useState<string[]>([]);

  // Autocomplete state
  const [suggestions, setSuggestions] = useState<Array<{ placeId: string; name: string; address: string }>>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Map state for results
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number } | null>(null);

  // Fetch destination suggestions
  const fetchSuggestions = useCallback(
    debounce(async (query: string) => {
      if (query.length < 2) { setSuggestions([]); return; }
      setLoadingSuggestions(true);
      try {
        const res = await api.get<any>('/places/search', { query, type: 'locality' });
        setSuggestions((res.data || []).slice(0, 5).map((p: any) => ({
          placeId: p.placeId,
          name: p.name,
          address: p.address,
        })));
        setShowSuggestions(true);
      } catch {
        setSuggestions([]);
      }
      setLoadingSuggestions(false);
    }, 400),
    []
  );

  // Geocode destination for map center when results load
  useEffect(() => {
    if (result && destination && !mapCenter) {
      api.get<any>('/geocode', { address: destination })
        .then(res => { if (res.data) setMapCenter({ lat: res.data.lat, lng: res.data.lng }); })
        .catch(() => {});
    }
  }, [result, destination, mapCenter]);

  // Close suggestions on click outside
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);
  const [travelStyle, setTravelStyle] = useState('solo');

  const canProceed = () => {
    switch (step) {
      case 0: return destination.length >= 2;
      case 1: return duration >= 1 && duration <= 30;
      case 2: return budget > 0;
      case 3: return interests.length >= 1;
      case 4: return true;
      default: return false;
    }
  };

  const toggleInterest = (interest: string) => {
    setInterests(prev =>
      prev.includes(interest)
        ? prev.filter(i => i !== interest)
        : [...prev, interest]
    );
  };

  const handleGenerate = async () => {
    if (!isAuthenticated) {
      toast.error('Please sign in to generate your itinerary');
      return;
    }

    setGenerating(true);
    try {
      const res = await api.post<any>('/itineraries/generate', {
        destination,
        duration,
        budget,
        interests,
        travelStyle,
        currency: 'INR',
      });
      setResult(res.data);
      toast.success('Itinerary generated!');
    } catch (error: any) {
      toast.error(error.message || 'Generation failed. Please try again.');
    }
    setGenerating(false);
  };

  const handleSave = async () => {
    if (!result) return;
    setSaving(true);
    try {
      // Mock save to DB since actual schema has title, destination, duration, budget, isPublic, content
      const res = await api.post<any>('/itineraries', {
        title: result.itinerary?.title || `${duration}-Day ${destination} Trip`,
        destination,
        duration,
        budget,
        isPublic: true,
        content: result.itinerary
      });
      setSavedId(res.data.id);
      toast.success('Itinerary saved!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to save itinerary');
    }
    setSaving(false);
  };

  const handleShare = () => {
    if (!savedId) {
      toast.error('Please save the itinerary first');
      return;
    }
    const url = `${window.location.origin}/itinerary/${savedId}`;
    navigator.clipboard.writeText(url);
    toast.success('Share link copied to clipboard!');
  };

  if (result) {
    const itinerary = result.itinerary;
    const meta = result.meta;
    const rawDays = itinerary?.days || '[]';
    const days = Array.isArray(rawDays) ? rawDays : JSON.parse(rawDays);

    return (
      <div className="min-h-screen pt-20 pb-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 text-sm font-medium mb-4">
              <Sparkles className="w-4 h-4" /> AI Generated
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold font-heading mb-3">
              {itinerary?.title || `${duration}-Day ${destination} Trip`}
            </h1>
            <p className="text-surface-500">
              {destination} · {duration} days · {formatCurrency(budget)} budget · {travelStyle}
            </p>
            <div className="flex justify-center gap-3 mt-6">
              <button 
                onClick={handleSave}
                disabled={saving || !!savedId}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm transition-colors ${
                  savedId 
                    ? 'border-emerald-500 text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20' 
                    : 'border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-800'
                }`}
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} 
                {savedId ? 'Saved' : 'Save'}
              </button>
              <button 
                onClick={handleShare}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border border-surface-200 dark:border-surface-700 text-sm hover:bg-surface-50 dark:hover:bg-surface-800"
              >
                <Share2 className="w-4 h-4" /> Share
              </button>
              <ExportPDF elementId="itinerary-content" title={itinerary?.title || 'Itinerary'} />
              <button
                onClick={() => { setResult(null); setStep(0); }}
                className="flex items-center gap-2 px-4 py-2 rounded-xl gradient-primary text-white text-sm"
              >
                <Sparkles className="w-4 h-4" /> New Plan
              </button>
            </div>
          </motion.div>

          {/* Tips & Info */}
          {meta && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-12">
              {meta.bestTimeToVisit && (
                <div className="glass-card p-4">
                  <p className="text-xs font-semibold text-surface-400 mb-1">Best Time to Visit</p>
                  <p className="font-medium">{meta.bestTimeToVisit}</p>
                </div>
              )}
              <div className="glass-card p-4">
                <p className="text-xs font-semibold text-surface-400 mb-1">Estimated Cost</p>
                <p className="font-medium text-primary-600 dark:text-primary-400">{formatCurrency(itinerary?.totalCost || budget)}</p>
              </div>
              <div className="glass-card p-4">
                <p className="text-xs font-semibold text-surface-400 mb-1">Duration</p>
                <p className="font-medium">{duration} Days, {duration - 1} Nights</p>
              </div>
            </div>
          )}

          {/* Weather for Destination */}
          <div className="mb-8">
            <WeatherWidget city={destination} />
          </div>

          {/* Gemini AI Planner Chat */}
          <div className="mb-8">
            <PlannerChat
              destination={destination}
              duration={duration}
              budget={budget}
              travelStyle={travelStyle}
              interests={interests}
            />
          </div>

          {/* Interactive Map */}
          <div className="mb-12">
            <InteractiveMap
              markers={days.flatMap((d: any, dayIdx: number) => {
                const activities = [...(d.morning || []), ...(d.afternoon || []), ...(d.evening || [])];
                return activities
                  .filter((a: any) => a.coordinates || a.lat)
                  .map((a: any, aIdx: number) => ({
                    id: `day${dayIdx}-act${aIdx}`,
                    lat: a.coordinates?.lat || a.lat || (mapCenter?.lat || 28.6139) + (dayIdx * 0.005 + aIdx * 0.002),
                    lng: a.coordinates?.lng || a.lng || (mapCenter?.lng || 77.2090) + (dayIdx * 0.003 + aIdx * 0.004),
                    title: a.activity || a.name || a.title || `Day ${d.day} Activity`,
                    type: a.type || 'tourist_attraction',
                    info: `Day ${d.day}`,
                  }));
              })}
              center={mapCenter || { lat: 28.6139, lng: 77.2090 }}
              zoom={12}
              height="450px"
              routePath={
                days.flatMap((d: any) => {
                  const activities = [...(d.morning || []), ...(d.afternoon || []), ...(d.evening || [])];
                  return activities
                    .filter((a: any) => a.coordinates || a.lat)
                    .map((a: any) => ({
                      lat: a.coordinates?.lat || a.lat || (mapCenter?.lat || 28.6139),
                      lng: a.coordinates?.lng || a.lng || (mapCenter?.lng || 77.2090),
                    }));
                })
              }
            />
          </div>

          {/* Day-by-Day Timeline */}
          <div id="itinerary-content" className="space-y-6">
            <DraggableItinerary
              days={days.map((d: any) => ({
                day: d.day,
                title: d.title,
                activities: [
                  ...(d.morning || []),
                  ...(d.afternoon || []),
                  ...(d.evening || []),
                ]
              }))}
              onUpdate={(newDays) => {
                setResult((prev: any) => ({
                  ...prev,
                  itinerary: {
                    ...prev.itinerary,
                    days: newDays.map((d: any) => ({
                      ...d,
                      // For simplicity, just putting all dragged activities back into morning
                      // A more sophisticated system would bucket them by time
                      morning: d.activities,
                      afternoon: [],
                      evening: []
                    }))
                  }
                }));
              }}
              isEditable={true}
            />
          </div>

          {/* Packing List & Tips */}
          {meta && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-12">
              {meta.packingList?.length > 0 && (
                <div className="glass-card p-6">
                  <h3 className="font-bold text-lg mb-4">🎒 Packing List</h3>
                  <div className="flex flex-wrap gap-2">
                    {meta.packingList.map((item: string, i: number) => (
                      <span key={i} className="px-3 py-1.5 rounded-full bg-surface-100 dark:bg-surface-800 text-sm">{item}</span>
                    ))}
                  </div>
                </div>
              )}
              {meta.travelTips?.length > 0 && (
                <div className="glass-card p-6">
                  <h3 className="font-bold text-lg mb-4">💡 Travel Tips</h3>
                  <ul className="space-y-2">
                    {meta.travelTips.map((tip: string, i: number) => (
                      <li key={i} className="text-sm text-surface-600 dark:text-surface-300 flex items-start gap-2">
                        <span className="text-primary-500 mt-0.5">•</span> {tip}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-20">
      {/* Hero */}
      <section className="relative py-16 overflow-hidden">
        <div className="absolute inset-0 gradient-hero" />
        <div className="relative z-10 mx-auto max-w-3xl px-4 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white/90 text-sm font-medium mb-6">
              <Sparkles className="w-4 h-4 text-accent-400" /> Powered by Gemini AI
            </span>
            <h1 className="text-4xl sm:text-5xl font-bold text-white font-display mb-4">
              AI Trip Planner
            </h1>
            <p className="text-white/70 text-lg">
              Tell us about your dream trip and let AI create the perfect itinerary.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Wizard */}
      <section className="py-12">
        <div className="mx-auto max-w-2xl px-4">
          {/* Progress */}
          <div className="flex items-center justify-between mb-10">
            {STEPS.map((s, i) => (
              <div key={s} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                  i <= step ? 'gradient-primary text-white shadow-lg shadow-primary-500/25' : 'bg-surface-200 dark:bg-surface-700 text-surface-400'
                }`}>
                  {i + 1}
                </div>
                {i < STEPS.length - 1 && (
                  <div className={`hidden sm:block w-16 h-0.5 mx-2 transition-colors ${
                    i < step ? 'bg-primary-500' : 'bg-surface-200 dark:bg-surface-700'
                  }`} />
                )}
              </div>
            ))}
          </div>

          {/* Step Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="glass-card p-8"
            >
              {step === 0 && (
                <div>
                  <h2 className="text-2xl font-bold font-heading mb-2">Where do you want to go?</h2>
                  <p className="text-surface-500 mb-6">Enter a city, country, or region.</p>
                  <div className="relative" ref={suggestionsRef}>
                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-400" />
                    <input
                      type="text"
                      value={destination}
                      onChange={(e) => {
                        setDestination(e.target.value);
                        fetchSuggestions(e.target.value);
                      }}
                      onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                      placeholder="e.g., Bali, Paris, Tokyo..."
                      className="w-full pl-12 pr-12 py-4 text-lg rounded-xl border-2 border-surface-200 dark:border-surface-700 bg-transparent focus:border-primary-500 focus:outline-none"
                      autoFocus
                      id="planner-destination-input"
                    />
                    {loadingSuggestions && (
                      <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-primary-500 animate-spin" />
                    )}

                    {/* Autocomplete Dropdown */}
                    <AnimatePresence>
                      {showSuggestions && suggestions.length > 0 && (
                        <motion.div
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          className="absolute top-full left-0 right-0 mt-2 glass-card shadow-xl overflow-hidden z-50"
                        >
                          {suggestions.map((s) => (
                            <button
                              key={s.placeId}
                              onClick={() => {
                                setDestination(s.name);
                                setShowSuggestions(false);
                                setSuggestions([]);
                              }}
                              className="flex items-start gap-3 w-full px-4 py-3 text-left hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
                            >
                              <MapPin className="w-4 h-4 mt-0.5 text-primary-500 shrink-0" />
                              <div className="min-w-0">
                                <p className="font-medium text-sm truncate">{s.name}</p>
                                <p className="text-xs text-surface-400 truncate">{s.address}</p>
                              </div>
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div>
                  <h2 className="text-2xl font-bold font-heading mb-2">How many days?</h2>
                  <p className="text-surface-500 mb-6">Choose your trip duration (1-30 days).</p>
                  <div className="flex items-center justify-center gap-6">
                    <button
                      onClick={() => setDuration(d => Math.max(1, d - 1))}
                      className="w-14 h-14 rounded-2xl border-2 border-surface-200 dark:border-surface-700 flex items-center justify-center text-2xl hover:bg-surface-50 dark:hover:bg-surface-800"
                    >
                      −
                    </button>
                    <div className="text-center">
                      <span className="text-6xl font-bold gradient-text">{duration}</span>
                      <p className="text-surface-400 mt-1">days</p>
                    </div>
                    <button
                      onClick={() => setDuration(d => Math.min(30, d + 1))}
                      className="w-14 h-14 rounded-2xl border-2 border-surface-200 dark:border-surface-700 flex items-center justify-center text-2xl hover:bg-surface-50 dark:hover:bg-surface-800"
                    >
                      +
                    </button>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={30}
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    className="w-full mt-6 accent-primary-500"
                  />
                </div>
              )}

              {step === 2 && (
                <div>
                  <h2 className="text-2xl font-bold font-heading mb-2">What&apos;s your budget?</h2>
                  <p className="text-surface-500 mb-6">Total budget per person in INR.</p>
                  <div className="text-center mb-6">
                    <span className="text-5xl font-bold gradient-text">{formatCurrency(budget)}</span>
                  </div>
                  <input
                    type="range"
                    min={5000}
                    max={500000}
                    step={5000}
                    value={budget}
                    onChange={(e) => setBudget(Number(e.target.value))}
                    className="w-full accent-primary-500"
                  />
                  <div className="flex justify-between text-xs text-surface-400 mt-2">
                    <span>₹5,000</span>
                    <span>₹5,00,000</span>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div>
                  <h2 className="text-2xl font-bold font-heading mb-2">What are you into?</h2>
                  <p className="text-surface-500 mb-6">Select your interests (at least one).</p>
                  <div className="flex flex-wrap gap-2">
                    {TRAVEL_INTERESTS.map((interest) => (
                      <button
                        key={interest}
                        onClick={() => toggleInterest(interest)}
                        className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                          interests.includes(interest)
                            ? 'gradient-primary text-white shadow-lg shadow-primary-500/25'
                            : 'border border-surface-200 dark:border-surface-700 hover:border-primary-500 hover:text-primary-600'
                        }`}
                      >
                        {interest}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div>
                  <h2 className="text-2xl font-bold font-heading mb-2">Who&apos;s traveling?</h2>
                  <p className="text-surface-500 mb-6">Select your travel style.</p>
                  <div className="grid grid-cols-2 gap-4">
                    {TRAVEL_STYLES.map((style) => (
                      <button
                        key={style.value}
                        onClick={() => setTravelStyle(style.value)}
                        className={`p-4 rounded-xl text-center transition-all ${
                          travelStyle === style.value
                            ? 'gradient-primary text-white shadow-lg shadow-primary-500/25'
                            : 'border-2 border-surface-200 dark:border-surface-700 hover:border-primary-500'
                        }`}
                      >
                        <span className="text-3xl">{style.icon}</span>
                        <p className="font-medium mt-2">{style.label}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Navigation */}
          <div className="flex justify-between mt-8">
            <button
              onClick={() => setStep(s => s - 1)}
              disabled={step === 0}
              className="flex items-center gap-2 px-6 py-3 rounded-xl border border-surface-200 dark:border-surface-700 font-medium disabled:opacity-30 hover:bg-surface-50 dark:hover:bg-surface-800 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>

            {step < STEPS.length - 1 ? (
              <button
                onClick={() => setStep(s => s + 1)}
                disabled={!canProceed()}
                className="flex items-center gap-2 px-6 py-3 rounded-xl gradient-primary text-white font-bold shadow-lg shadow-primary-500/25 disabled:opacity-50 transition-all"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex flex-col items-end gap-2">
                <button
                  onClick={handleGenerate}
                  disabled={generating || !canProceed()}
                  className="flex items-center gap-2 px-8 py-3 rounded-xl gradient-primary text-white font-bold shadow-lg shadow-primary-500/25 disabled:opacity-50 transition-all"
                >
                  {generating ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Generating with Gemini...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      Generate with Gemini AI
                    </>
                  )}
                </button>
                {!isAuthenticated && (
                  <p className="text-xs text-surface-400">
                    ⚠️ You must be{' '}
                    <a href="/auth/login" className="text-primary-500 underline font-medium">signed in</a>{' '}
                    to generate
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
