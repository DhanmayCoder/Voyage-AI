'use client';

import { useState, useEffect } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Calendar, MapPin, Users, Clock, ChevronRight } from 'lucide-react';
import api from '@/lib/api';
import Link from 'next/link';

export default function BookingsPage() {
  const { isAuthenticated } = useAuthStore();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isAuthenticated) {
      api.get<any>('/bookings/my-bookings').then(res => {
        setBookings(res.data || []);
        setLoading(false);
      }).catch(() => setLoading(false));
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
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center gap-2 mb-2 text-sm text-surface-400">
          <Link href="/dashboard" className="hover:text-primary-500">Dashboard</Link>
          <ChevronRight className="w-3 h-3" />
          <span>Bookings</span>
        </div>
        <h1 className="text-3xl font-bold font-heading mb-8">My Bookings</h1>

        {loading ? (
          <div className="space-y-4">
            {Array(3).fill(null).map((_, i) => <div key={i} className="h-32 skeleton rounded-2xl" />)}
          </div>
        ) : bookings.length === 0 ? (
          <div className="text-center py-20 glass-card rounded-2xl">
            <Calendar className="w-12 h-12 mx-auto mb-4 text-surface-300" />
            <h2 className="text-xl font-bold mb-2">No bookings yet</h2>
            <p className="text-surface-500 mb-6">Start planning your next adventure!</p>
            <Link href="/packages" className="px-6 py-3 rounded-xl gradient-primary text-white font-bold">Browse Packages</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => (
              <div key={booking.id} className="glass-card p-6">
                <div className="flex flex-col sm:flex-row gap-6">
                  <div className="w-full sm:w-32 h-24 rounded-xl overflow-hidden flex-shrink-0">
                    <img
                      src={booking.package?.images?.[0] || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=200'}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-bold text-lg">{booking.package?.title}</h3>
                        <p className="text-sm text-surface-400 flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> {booking.package?.destination}
                        </p>
                      </div>
                      <span className={`px-3 py-1 rounded-lg text-xs font-bold ${
                        booking.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' :
                        booking.status === 'PENDING' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' :
                        booking.status === 'CANCELLED' ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400' :
                        booking.status === 'COMPLETED' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                        'bg-surface-100 text-surface-600'
                      }`}>
                        {booking.status}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm text-surface-500">
                      <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {formatDate(booking.startDate)}</span>
                      <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {booking.travelers} travelers</span>
                      <span className="font-bold text-primary-600 dark:text-primary-400">{formatCurrency(booking.totalPrice)}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
