'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar, Search, ChevronLeft, ChevronRight, CheckCircle, XCircle, Clock,
  RefreshCw, Loader2, MapPin, Users, DollarSign,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { formatCurrency, formatDate } from '@/lib/utils';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import Link from 'next/link';

const STATUS_OPTIONS = ['ALL', 'PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'REFUNDED'];

const STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  CONFIRMED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  CANCELLED: 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
  COMPLETED: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  REFUNDED: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
};

export default function AdminBookingsPage() {
  const { user, isAuthenticated } = useAuthStore();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 15;

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit };
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (search) params.search = search;
      const res = await api.get<any>('/admin/bookings', params);
      setBookings(res.data || []);
      setTotal(res.pagination?.total || 0);
    } catch {
      toast.error('Failed to load bookings');
    }
    setLoading(false);
  }, [page, statusFilter, search]);

  useEffect(() => {
    if (isAuthenticated && user?.role === 'ADMIN') fetchBookings();
  }, [isAuthenticated, user, fetchBookings]);

  const updateStatus = async (bookingId: string, status: string) => {
    try {
      await api.put(`/bookings/${bookingId}/status`, { status });
      setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status } : b));
      toast.success(`Booking ${status.toLowerCase()}`);
    } catch {
      toast.error('Failed to update status');
    }
  };

  if (!isAuthenticated || user?.role !== 'ADMIN') {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🔒</div>
          <h2 className="text-2xl font-bold mb-2">Admin Access Required</h2>
          <Link href="/auth/login" className="px-6 py-3 rounded-xl gradient-primary text-white font-bold">Sign In</Link>
        </div>
      </div>
    );
  }

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="min-h-screen pt-20 bg-surface-50 dark:bg-surface-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 mb-2 text-sm text-surface-400">
          <Link href="/admin" className="hover:text-primary-500">Admin</Link>
          <ChevronRight className="w-3 h-3" />
          <span>Bookings</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <h1 className="text-2xl font-bold font-heading flex items-center gap-2">
            <Calendar className="w-6 h-6 text-primary-500" /> Booking Management
          </h1>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search bookings..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:border-primary-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Status Filter */}
        <div className="flex flex-wrap gap-2 mb-6">
          {STATUS_OPTIONS.map(s => (
            <button
              key={s}
              onClick={() => { setStatusFilter(s); setPage(1); }}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                statusFilter === s
                  ? 'gradient-primary text-white shadow-lg shadow-primary-500/25'
                  : 'border border-surface-200 dark:border-surface-700 hover:border-primary-500 hover:text-primary-600'
              }`}
            >
              {s === 'ALL' ? 'All' : s.charAt(0) + s.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        {/* Bookings Table */}
        <div className="glass-card overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
            </div>
          ) : bookings.length === 0 ? (
            <div className="text-center py-20">
              <Calendar className="w-12 h-12 mx-auto mb-4 text-surface-300" />
              <h3 className="text-lg font-bold mb-1">No bookings found</h3>
              <p className="text-surface-500 text-sm">Try adjusting filters.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-surface-400 border-b border-surface-200 dark:border-surface-700 bg-surface-50/50 dark:bg-surface-900/50">
                    <th className="px-6 py-4 font-medium">Booking</th>
                    <th className="px-6 py-4 font-medium">Customer</th>
                    <th className="px-6 py-4 font-medium">Package</th>
                    <th className="px-6 py-4 font-medium">Status</th>
                    <th className="px-6 py-4 font-medium">Dates</th>
                    <th className="px-6 py-4 font-medium text-right">Amount</th>
                    <th className="px-6 py-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100 dark:divide-surface-800">
                  {bookings.map((b, i) => (
                    <motion.tr
                      key={b.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.03 }}
                      className="hover:bg-surface-50 dark:hover:bg-surface-800/30 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <p className="font-mono text-xs text-surface-400">{b.id.slice(0, 8)}...</p>
                        <p className="text-xs text-surface-400">{formatDate(b.createdAt)}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-medium">{b.user?.name}</p>
                        <p className="text-xs text-surface-400">{b.user?.email}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-medium">{b.package?.title}</p>
                        <p className="text-xs text-surface-400 flex items-center gap-1">
                          <Users className="w-3 h-3" /> {b.travelers} travelers
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${STATUS_STYLES[b.status] || ''}`}>
                          {b.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-surface-500 text-xs">
                        <p>{formatDate(b.startDate)}</p>
                        <p>→ {formatDate(b.endDate)}</p>
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-primary-600 dark:text-primary-400">
                        {formatCurrency(b.totalPrice)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {b.status === 'PENDING' && (
                            <>
                              <button
                                onClick={() => updateStatus(b.id, 'CONFIRMED')}
                                title="Confirm"
                                className="p-1.5 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-emerald-500 transition-colors"
                              >
                                <CheckCircle className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => updateStatus(b.id, 'CANCELLED')}
                                title="Cancel"
                                className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-500 transition-colors"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          {b.status === 'CONFIRMED' && (
                            <button
                              onClick={() => updateStatus(b.id, 'COMPLETED')}
                              title="Mark Complete"
                              className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/30 text-blue-500 transition-colors"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                          )}
                          {(b.status === 'CONFIRMED' || b.status === 'COMPLETED') && (
                            <button
                              onClick={() => updateStatus(b.id, 'REFUNDED')}
                              title="Refund"
                              className="p-1.5 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-950/30 text-purple-500 transition-colors"
                            >
                              <RefreshCw className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-6">
            <p className="text-sm text-surface-500">
              Showing {((page - 1) * limit) + 1}–{Math.min(page * limit, total)} of {total}
            </p>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-2 rounded-lg border border-surface-200 dark:border-surface-700 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
              <span className="text-sm font-medium px-3">{page} / {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-2 rounded-lg border border-surface-200 dark:border-surface-700 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
