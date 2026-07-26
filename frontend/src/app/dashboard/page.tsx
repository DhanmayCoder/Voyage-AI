'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Map, Calendar, Bookmark, User, Settings,
  Plane, Sparkles, TrendingUp, Clock, MapPin, ChevronRight,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { formatCurrency, formatDate } from '@/lib/utils';
import api from '@/lib/api';

const SIDEBAR_LINKS = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/dashboard/bookings', label: 'My Bookings', icon: Calendar },
  { href: '/dashboard/itineraries', label: 'AI Itineraries', icon: Sparkles },
  { href: '/dashboard/saved', label: 'Saved Places', icon: Bookmark },
  { href: '/dashboard/profile', label: 'Profile', icon: User },
];

export default function DashboardPage() {
  const { user, isAuthenticated } = useAuthStore();
  const [bookings, setBookings] = useState<any[]>([]);
  const [itineraries, setItineraries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isAuthenticated) {
      Promise.all([
        api.get<any>('/bookings/my-bookings', { limit: 5 }).catch(() => ({ data: [] })),
        api.get<any>('/itineraries').catch(() => ({ data: [] })),
      ]).then(([bookRes, itinRes]) => {
        setBookings(bookRes.data || []);
        setItineraries(itinRes.data || []);
        setLoading(false);
      });
    }
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Please sign in</h2>
          <Link href="/auth/login" className="px-6 py-3 rounded-xl gradient-primary text-white font-bold">Sign In</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-20 bg-surface-50 dark:bg-surface-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar */}
          <aside className="lg:w-64 flex-shrink-0">
            <div className="glass-card p-6 mb-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl gradient-primary text-white flex items-center justify-center text-xl font-bold">
                  {user?.name?.[0] || '?'}
                </div>
                <div>
                  <p className="font-bold">{user?.name}</p>
                  <p className="text-sm text-surface-400">{user?.email}</p>
                </div>
              </div>
            </div>

            <nav className="glass-card p-2">
              {SIDEBAR_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
                >
                  <link.icon className="w-5 h-5 text-surface-400" />
                  {link.label}
                </Link>
              ))}
            </nav>
          </aside>

          {/* Main */}
          <main className="flex-1 space-y-6">
            {/* Welcome */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card p-6 gradient-hero text-white rounded-2xl"
            >
              <h1 className="text-2xl font-bold font-heading mb-2">
                Welcome back, {user?.name?.split(' ')[0]}! 👋
              </h1>
              <p className="text-white/70">Ready for your next adventure? Here&apos;s your travel overview.</p>
              <div className="flex gap-3 mt-4">
                <Link href="/planner" className="px-4 py-2 rounded-xl bg-white/20 backdrop-blur-sm text-sm font-medium hover:bg-white/30 transition-colors flex items-center gap-1">
                  <Sparkles className="w-4 h-4" /> Plan a Trip
                </Link>
                <Link href="/flights" className="px-4 py-2 rounded-xl bg-white/20 backdrop-blur-sm text-sm font-medium hover:bg-white/30 transition-colors flex items-center gap-1">
                  <Plane className="w-4 h-4" /> Search Flights
                </Link>
              </div>
            </motion.div>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Bookings', value: user?._count?.bookings || 0, icon: Calendar, color: 'text-blue-500' },
                { label: 'Itineraries', value: user?._count?.itineraries || 0, icon: Sparkles, color: 'text-purple-500' },
                { label: 'Reviews', value: user?._count?.reviews || 0, icon: TrendingUp, color: 'text-emerald-500' },
                { label: 'Saved', value: user?._count?.savedPlaces || 0, icon: Bookmark, color: 'text-rose-500' },
              ].map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="glass-card p-4"
                >
                  <stat.icon className={`w-5 h-5 ${stat.color} mb-2`} />
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-xs text-surface-400">{stat.label}</p>
                </motion.div>
              ))}
            </div>

            {/* Recent Bookings */}
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold font-heading">Recent Bookings</h2>
                <Link href="/dashboard/bookings" className="text-sm text-primary-600 dark:text-primary-400 flex items-center gap-1">
                  View All <ChevronRight className="w-3 h-3" />
                </Link>
              </div>
              {loading ? (
                <div className="space-y-3">
                  {Array(3).fill(null).map((_, i) => <div key={i} className="h-16 skeleton rounded-xl" />)}
                </div>
              ) : bookings.length === 0 ? (
                <div className="text-center py-8 text-surface-400">
                  <Calendar className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No bookings yet</p>
                  <Link href="/packages" className="text-sm text-primary-600 dark:text-primary-400 hover:underline">Browse Packages</Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {bookings.map((booking) => (
                    <div key={booking.id} className="flex items-center gap-4 p-3 rounded-xl bg-surface-50 dark:bg-surface-800/50">
                      <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0">
                        <img
                          src={booking.package?.images?.[0] || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=100'}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm truncate">{booking.package?.title}</p>
                        <p className="text-xs text-surface-400 flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> {booking.package?.destination}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className={`px-2 py-1 rounded-lg text-xs font-medium ${
                          booking.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' :
                          booking.status === 'PENDING' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' :
                          booking.status === 'CANCELLED' ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400' :
                          'bg-surface-100 text-surface-600'
                        }`}>
                          {booking.status}
                        </span>
                        <p className="text-xs text-surface-400 mt-1">{formatCurrency(booking.totalPrice)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* AI Itineraries */}
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold font-heading">AI Itineraries</h2>
                <Link href="/planner" className="text-sm text-primary-600 dark:text-primary-400 flex items-center gap-1">
                  Create New <ChevronRight className="w-3 h-3" />
                </Link>
              </div>
              {itineraries.length === 0 ? (
                <div className="text-center py-8 text-surface-400">
                  <Sparkles className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No AI itineraries yet</p>
                  <Link href="/planner" className="text-sm text-primary-600 dark:text-primary-400 hover:underline">Create your first plan</Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {itineraries.slice(0, 4).map((itin) => (
                    <Link key={itin.id} href={`/dashboard/itineraries`} className="p-4 rounded-xl bg-surface-50 dark:bg-surface-800/50 hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors">
                      <p className="font-semibold text-sm">{itin.title}</p>
                      <div className="flex items-center gap-3 mt-2 text-xs text-surface-400">
                        <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {itin.destination}</span>
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {itin.duration}d</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
