'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Users, Package, Calendar, MessageSquare, Settings,
  TrendingUp, DollarSign, Eye, Star, ChevronRight, BarChart3,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { formatCurrency } from '@/lib/utils';
import api from '@/lib/api';
import Link from 'next/link';

const ADMIN_LINKS = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/packages', label: 'Packages', icon: Package },
  { href: '/admin/bookings', label: 'Bookings', icon: Calendar },
  { href: '/admin/contacts', label: 'Messages', icon: MessageSquare },
];

export default function AdminPage() {
  const { user, isAuthenticated } = useAuthStore();
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isAuthenticated && user?.role === 'ADMIN') {
      api.get<any>('/admin/dashboard').then(res => {
        setDashboard(res.data);
        setLoading(false);
      }).catch(() => setLoading(false));
    }
  }, [isAuthenticated, user]);

  if (!isAuthenticated || user?.role !== 'ADMIN') {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🔒</div>
          <h2 className="text-2xl font-bold mb-2">Admin Access Required</h2>
          <p className="text-surface-500 mb-6">You need admin privileges to access this page.</p>
          <Link href="/auth/login" className="px-6 py-3 rounded-xl gradient-primary text-white font-bold">Sign In as Admin</Link>
        </div>
      </div>
    );
  }

  const stats = dashboard?.stats || {};

  return (
    <div className="min-h-screen pt-20 bg-surface-50 dark:bg-surface-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar */}
          <aside className="lg:w-64 flex-shrink-0">
            <div className="glass-card p-4 mb-4">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-primary-500" /> Admin Panel
              </h3>
            </div>
            <nav className="glass-card p-2">
              {ADMIN_LINKS.map((link) => (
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
            <h1 className="text-2xl font-bold font-heading">Dashboard Overview</h1>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Users', value: stats.totalUsers || 0, icon: Users, color: 'from-blue-500 to-indigo-500', change: '+12%' },
                { label: 'Total Bookings', value: stats.totalBookings || 0, icon: Calendar, color: 'from-emerald-500 to-teal-500', change: '+8%' },
                { label: 'Revenue', value: formatCurrency(stats.totalRevenue || 0), icon: DollarSign, color: 'from-amber-500 to-orange-500', change: '+23%' },
                { label: 'Active Packages', value: stats.totalPackages || 0, icon: Package, color: 'from-purple-500 to-pink-500', change: '+3' },
              ].map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="glass-card p-5"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.color} text-white flex items-center justify-center`}>
                      <stat.icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-medium text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded-full">
                      {stat.change}
                    </span>
                  </div>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-sm text-surface-400">{stat.label}</p>
                </motion.div>
              ))}
            </div>

            {/* Recent Bookings */}
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold font-heading">Recent Bookings</h2>
                <Link href="/admin/bookings" className="text-sm text-primary-600 dark:text-primary-400 flex items-center gap-1">
                  View All <ChevronRight className="w-3 h-3" />
                </Link>
              </div>
              {loading ? (
                <div className="space-y-3">
                  {Array(5).fill(null).map((_, i) => <div key={i} className="h-12 skeleton rounded-xl" />)}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-surface-400 border-b border-surface-200 dark:border-surface-700">
                        <th className="pb-3 font-medium">Customer</th>
                        <th className="pb-3 font-medium">Package</th>
                        <th className="pb-3 font-medium">Status</th>
                        <th className="pb-3 font-medium text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-100 dark:divide-surface-800">
                      {(dashboard?.recentBookings || []).map((booking: any) => (
                        <tr key={booking.id}>
                          <td className="py-3">
                            <p className="font-medium">{booking.user?.name}</p>
                            <p className="text-xs text-surface-400">{booking.user?.email}</p>
                          </td>
                          <td className="py-3 text-surface-500">{booking.package?.title}</td>
                          <td className="py-3">
                            <span className={`px-2 py-1 rounded-lg text-xs font-medium ${
                              booking.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' :
                              booking.status === 'PENDING' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' :
                              'bg-surface-100 text-surface-600'
                            }`}>
                              {booking.status}
                            </span>
                          </td>
                          <td className="py-3 text-right font-medium">{formatCurrency(booking.totalPrice)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Booking Status Breakdown */}
            <div className="glass-card p-6">
              <h2 className="text-lg font-bold font-heading mb-4">Booking Status</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {(dashboard?.bookingsByStatus || []).map((item: any) => (
                  <div key={item.status} className="p-4 rounded-xl bg-surface-50 dark:bg-surface-800/50 text-center">
                    <p className="text-2xl font-bold">{item._count}</p>
                    <p className="text-xs text-surface-400 mt-1">{item.status}</p>
                  </div>
                ))}
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
