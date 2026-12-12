'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Search, MapPin, Calendar, Users, ChevronRight, Star, Clock, Sparkles,
  Plane, Hotel, Utensils, Map, TrendingUp, Shield, HeadphonesIcon, Award,
} from 'lucide-react';
import { formatCurrency, parseJsonField } from '@/lib/utils';
import api from '@/lib/api';

// Deterministic pseudo-random number generator to avoid hydration mismatches
function seededRandom(seed: number) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function generateParticles(count: number, seedOffset: number) {
  return Array.from({ length: count }, (_, i) => {
    const seed = i + seedOffset;
    // Round to 4 decimal places to ensure server & client produce identical strings
    const r = (v: number, d = 4) => Number(v.toFixed(d));
    return {
      left: `${r(seededRandom(seed * 1) * 100)}%`,
      top: `${r(seededRandom(seed * 2 + 100) * 100)}%`,
      animationDelay: `${r(seededRandom(seed * 3 + 200) * 6)}s`,
      animationDuration: `${r(4 + seededRandom(seed * 4 + 300) * 4)}s`,
    };
  });
}

const HERO_DESTINATIONS = [
  { name: 'Bali', image: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=1920&q=80' },
  { name: 'Switzerland', image: 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?w=1920&q=80' },
  { name: 'Maldives', image: 'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=1920&q=80' },
  { name: 'Rajasthan', image: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?w=1920&q=80' },
];

const STATS = [
  { label: 'Destinations', value: 500, suffix: '+', icon: MapPin },
  { label: 'Happy Travelers', value: 50000, suffix: '+', icon: Users },
  { label: '5-Star Reviews', value: 12000, suffix: '+', icon: Star },
  { label: 'Expert Guides', value: 200, suffix: '+', icon: Award },
];

const HOW_IT_WORKS = [
  { step: 1, title: 'Choose Your Destination', desc: 'Browse our curated collection or let AI suggest the perfect trip based on your preferences.', icon: Search },
  { step: 2, title: 'Plan with AI', desc: 'Our AI creates a personalized day-by-day itinerary tailored to your budget and interests.', icon: Sparkles },
  { step: 3, title: 'Book & Travel', desc: 'Secure booking with Razorpay, real-time tracking, weather updates, and 24/7 support.', icon: Plane },
];

const FEATURES = [
  { title: 'AI Itinerary Planner', desc: 'Generate personalized trip plans in seconds', icon: Sparkles, color: 'from-purple-500 to-indigo-500' },
  { title: 'Flight Search', desc: 'Compare flights from all major airlines', icon: Plane, color: 'from-blue-500 to-cyan-500' },
  { title: 'Hotel Discovery', desc: 'Find the perfect stay with Google Places', icon: Hotel, color: 'from-emerald-500 to-teal-500' },
  { title: 'Restaurant Finder', desc: 'Discover top-rated local dining spots', icon: Utensils, color: 'from-orange-500 to-red-500' },
  { title: 'Live Tracking', desc: 'Real-time location and interactive maps', icon: Map, color: 'from-pink-500 to-rose-500' },
  { title: 'Secure Payments', desc: 'Safe transactions with Razorpay', icon: Shield, color: 'from-amber-500 to-yellow-500' },
];

function AnimatedCounter({ value, suffix = '' }: { value: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const duration = 2000;
    const steps = 60;
    const increment = value / steps;
    let current = 0;
    
    const timer = setInterval(() => {
      current += increment;
      if (current >= value) {
        setCount(value);
        clearInterval(timer);
      } else {
        setCount(Math.floor(current));
      }
    }, duration / steps);
    
    return () => clearInterval(timer);
  }, [value]);

  return <span>{count.toLocaleString()}{suffix}</span>;
}

export default function HomePage() {
  const [heroIndex, setHeroIndex] = useState(0);
  const [packages, setPackages] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const heroParticles = useMemo(() => generateParticles(20, 0), []);
  const ctaParticles = useMemo(() => generateParticles(15, 1000), []);

  useEffect(() => {
    const interval = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % HERO_DESTINATIONS.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    api.get<any>('/packages/featured').then(res => {
      setPackages(res.data || []);
    }).catch(() => {});
  }, []);

  return (
    <>
      {/* ══ HERO SECTION ══ */}
      <section className="relative h-screen min-h-[700px] flex items-center justify-center overflow-hidden">
        {/* Background Images */}
        {HERO_DESTINATIONS.map((dest, i) => (
          <div
            key={dest.name}
            className="absolute inset-0 transition-opacity duration-1000"
            style={{ opacity: i === heroIndex ? 1 : 0 }}
          >
            <img
              src={dest.image}
              alt={dest.name}
              className="w-full h-full object-cover"
            />
          </div>
        ))}
        
        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/70" />
        
        {/* Floating Particles */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {heroParticles.map((style, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 bg-white/20 rounded-full animate-float"
              style={style}
            />
          ))}
        </div>

        {/* Content */}
        <div className="relative z-10 text-center px-4 max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white/90 text-sm font-medium mb-6">
              <Sparkles className="w-4 h-4 text-accent-400" />
              AI-Powered Travel Planning
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.15 }}
            className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white font-display leading-tight mb-6"
          >
            Discover Your Next
            <br />
            <span className="gradient-text">Adventure</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="text-lg sm:text-xl text-white/80 max-w-2xl mx-auto mb-10"
          >
            Let AI craft your perfect itinerary. Search flights, discover hotels, 
            explore restaurants, and book experiences — all in one place.
          </motion.p>

          {/* Search Bar */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.45 }}
            className="max-w-3xl mx-auto"
          >
            <div className="flex flex-col sm:flex-row gap-3 p-3 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 shadow-2xl">
              <div className="flex-1 flex items-center gap-3 px-4 py-3 rounded-xl bg-white/10">
                <MapPin className="w-5 h-5 text-white/60" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Where do you want to go?"
                  className="w-full bg-transparent text-white placeholder:text-white/50 focus:outline-none"
                />
              </div>
              <Link
                href={`/destinations${searchQuery ? `?search=${searchQuery}` : ''}`}
                className="px-8 py-3 rounded-xl gradient-primary text-white font-bold shadow-lg shadow-primary-500/30 hover:shadow-primary-500/50 hover:scale-105 transition-all duration-300 flex items-center justify-center gap-2"
              >
                <Search className="w-5 h-5" />
                Explore
              </Link>
            </div>
          </motion.div>

          {/* Destination Dots */}
          <div className="flex justify-center gap-3 mt-8">
            {HERO_DESTINATIONS.map((dest, i) => (
              <button
                key={dest.name}
                onClick={() => setHeroIndex(i)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-300 ${
                  i === heroIndex
                    ? 'bg-white text-surface-900'
                    : 'bg-white/20 text-white/70 hover:bg-white/30'
                }`}
              >
                {dest.name}
              </button>
            ))}
          </div>
        </div>

        {/* Scroll Indicator */}
        <motion.div
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <div className="w-6 h-10 rounded-full border-2 border-white/40 flex justify-center pt-2">
            <div className="w-1.5 h-3 rounded-full bg-white/60" />
          </div>
        </motion.div>
      </section>

      {/* ══ FEATURES GRID ══ */}
      <section className="py-24 bg-surface-50 dark:bg-surface-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-3xl sm:text-4xl font-bold font-heading"
            >
              Everything You Need to
              <span className="gradient-text"> Travel Smart</span>
            </motion.h2>
            <p className="text-surface-500 mt-4 max-w-2xl mx-auto">
              From AI-powered planning to real-time tracking, we&apos;ve got every aspect of your journey covered.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="glass-card p-6 group cursor-pointer"
              >
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center text-white mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  <feature.icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold font-heading mb-2">{feature.title}</h3>
                <p className="text-surface-500 text-sm">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ FEATURED PACKAGES ══ */}
      <section className="py-24 bg-surface-100/50 dark:bg-surface-900/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-12">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold font-heading">
                Featured <span className="gradient-text">Packages</span>
              </h2>
              <p className="text-surface-500 mt-2">Handpicked travel experiences for every kind of traveler.</p>
            </div>
            <Link
              href="/packages"
              className="hidden sm:flex items-center gap-1 text-primary-600 dark:text-primary-400 font-medium hover:gap-2 transition-all"
            >
              View All <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {(packages.length > 0 ? packages.slice(0, 8) : Array(4).fill(null)).map((pkg, i) => {
              const images = pkg ? parseJsonField<string[]>(pkg.images, []) : [];
              const mainImage = (Array.isArray(images) && images.length > 0 && typeof images[0] === 'string' && images[0].startsWith('http'))
                ? images[0]
                : typeof pkg?.images === 'string' && pkg.images.startsWith('http')
                ? pkg.images
                : 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800';

              return (
                <motion.div
                  key={pkg?.id || i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                >
                  {pkg ? (
                    <Link href={`/packages/${pkg.slug}`} className="glass-card overflow-hidden group block">
                      <div className="relative h-48 overflow-hidden bg-surface-200 dark:bg-surface-800">
                        <img
                          src={mainImage}
                          alt={pkg.title}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800';
                          }}
                        />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      {pkg.originalPrice && pkg.originalPrice > pkg.price && (
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-rose-500 text-white text-xs font-bold">
                          {Math.round((1 - pkg.price / pkg.originalPrice) * 100)}% OFF
                        </span>
                      )}
                      <div className="absolute bottom-3 left-3 right-3 flex justify-between items-end">
                        <div>
                          <p className="text-white font-bold text-lg leading-tight">{pkg.title}</p>
                          <p className="text-white/80 text-xs flex items-center gap-1 mt-1">
                            <MapPin className="w-3 h-3" />
                            {pkg.destination}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                            {formatCurrency(pkg.price)}
                          </p>
                          {pkg.originalPrice && (
                            <p className="text-xs text-surface-400 line-through">
                              {formatCurrency(pkg.originalPrice)}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <div className="flex items-center gap-1 text-accent-500">
                            <Star className="w-4 h-4 fill-current" />
                            <span className="font-semibold text-sm">{pkg.rating}</span>
                          </div>
                          <p className="text-xs text-surface-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {pkg.duration} days
                          </p>
                        </div>
                      </div>
                    </div>
                  </Link>
                ) : (
                  <div className="glass-card overflow-hidden">
                    <div className="h-48 skeleton" />
                    <div className="p-4 space-y-3">
                      <div className="h-4 skeleton w-3/4" />
                      <div className="h-3 skeleton w-1/2" />
                      <div className="h-6 skeleton w-1/3" />
                    </div>
                  </div>
                )}
              </motion.div>
            );
          })}
          </div>

          <Link
            href="/packages"
            className="sm:hidden flex items-center justify-center gap-1 mt-8 text-primary-600 dark:text-primary-400 font-medium"
          >
            View All Packages <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* ══ AI PLANNER CTA ══ */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 gradient-hero" />
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {ctaParticles.map((style, i) => (
            <div
              key={i}
              className="absolute w-2 h-2 bg-white/5 rounded-full animate-float"
              style={style}
            />
          ))}
        </div>
        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white/90 text-sm font-medium mb-6">
              <Sparkles className="w-4 h-4 text-accent-400" />
              Powered by AI
            </span>
            <h2 className="text-4xl sm:text-5xl font-bold text-white font-display mb-6">
              Let AI Plan Your<br />
              <span className="text-accent-400">Perfect Trip</span>
            </h2>
            <p className="text-lg text-white/70 max-w-2xl mx-auto mb-10">
              Tell us your destination, budget, and interests — our AI creates a detailed day-by-day 
              itinerary with activities, restaurants, hotels, and estimated costs.
            </p>
            <Link
              href="/planner"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-white text-surface-900 font-bold text-lg shadow-2xl shadow-black/20 hover:shadow-black/30 hover:scale-105 transition-all duration-300"
            >
              <Sparkles className="w-5 h-5 text-primary-500" />
              Start Planning
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ══ HOW IT WORKS ══ */}
      <section className="py-24 bg-surface-50 dark:bg-surface-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold font-heading">
              How It <span className="gradient-text">Works</span>
            </h2>
            <p className="text-surface-500 mt-4">Three simple steps to your dream vacation.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {HOW_IT_WORKS.map((item, i) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="text-center relative"
              >
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl gradient-primary text-white mb-6 shadow-lg shadow-primary-500/25">
                  <item.icon className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold font-heading mb-3">{item.title}</h3>
                <p className="text-surface-500">{item.desc}</p>
                {i < HOW_IT_WORKS.length - 1 && (
                  <div className="hidden md:block absolute top-8 left-[60%] w-[80%] h-px bg-gradient-to-r from-primary-300 to-transparent dark:from-primary-700" />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ STATS ══ */}
      <section className="py-20 bg-surface-100/50 dark:bg-surface-900/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {STATS.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="text-center"
              >
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 mb-3">
                  <stat.icon className="w-6 h-6" />
                </div>
                <p className="text-3xl sm:text-4xl font-bold font-heading">
                  <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                </p>
                <p className="text-surface-500 text-sm mt-1">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ FINAL CTA ══ */}
      <section className="py-24 bg-surface-50 dark:bg-surface-950">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold font-heading mb-6">
            Ready to Start Your <span className="gradient-text">Journey?</span>
          </h2>
          <p className="text-surface-500 text-lg mb-10 max-w-2xl mx-auto">
            Join thousands of travelers who trust VoyageAI to plan their perfect trips.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link
              href="/auth/register"
              className="px-8 py-4 rounded-2xl gradient-primary text-white font-bold text-lg shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 hover:scale-105 transition-all duration-300"
            >
              Create Free Account
            </Link>
            <Link
              href="/packages"
              className="px-8 py-4 rounded-2xl border-2 border-surface-200 dark:border-surface-700 font-bold text-lg hover:border-primary-500 dark:hover:border-primary-500 hover:text-primary-600 transition-all duration-300"
            >
              Browse Packages
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
