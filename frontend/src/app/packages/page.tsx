'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Search, MapPin, Star, Clock, Filter, ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import { formatCurrency, parseJsonField } from '@/lib/utils';
import { CATEGORIES, REGIONS } from '@/lib/constants';
import api from '@/lib/api';

export default function PackagesPage() {
  const [packages, setPackages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [region, setRegion] = useState('');
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchPackages();
  }, [search, category, region, sort, order, page]);

  const fetchPackages = async () => {
    setLoading(true);
    try {
      const res = await api.get<any>('/packages', {
        page, limit: 12, search, category, region, sort, order,
      });
      setPackages(res.data || []);
      setTotalPages(res.meta?.totalPages || 1);
    } catch {
      setPackages([]);
    }
    setLoading(false);
  };

  const clearFilters = () => {
    setSearch(''); setCategory(''); setRegion('');
    setSort('createdAt'); setOrder('desc'); setPage(1);
  };

  const hasFilters = search || category || region;

  return (
    <div className="min-h-screen pt-20">
      {/* Hero */}
      <section className="relative py-20 overflow-hidden">
        <div className="absolute inset-0 gradient-hero" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl sm:text-5xl font-bold text-white font-display mb-4"
          >
            Travel Packages
          </motion.h1>
          <p className="text-white/70 text-lg max-w-2xl mx-auto mb-8">
            Curated travel experiences for every type of adventurer.
          </p>

          {/* Search Bar */}
          <div className="max-w-xl mx-auto">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search packages, destinations..."
                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/30"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Filters Bar */}
          <div className="flex flex-wrap items-center gap-3 mb-8">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-800 transition-colors text-sm font-medium"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
              {hasFilters && <span className="w-2 h-2 rounded-full bg-primary-500" />}
            </button>

            <select
              value={category}
              onChange={(e) => { setCategory(e.target.value); setPage(1); }}
              className="px-4 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.icon} {c.label}</option>
              ))}
            </select>

            <select
              value={region}
              onChange={(e) => { setRegion(e.target.value); setPage(1); }}
              className="px-4 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">All Regions</option>
              {REGIONS.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>

            <select
              value={`${sort}-${order}`}
              onChange={(e) => {
                const [s, o] = e.target.value.split('-');
                setSort(s); setOrder(o); setPage(1);
              }}
              className="px-4 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="createdAt-desc">Newest First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating-desc">Top Rated</option>
              <option value="duration-asc">Shortest Trip</option>
              <option value="duration-desc">Longest Trip</option>
            </select>

            {hasFilters && (
              <button
                onClick={clearFilters}
                className="flex items-center gap-1 px-3 py-2.5 text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-xl transition-colors"
              >
                <X className="w-4 h-4" /> Clear
              </button>
            )}
          </div>

          {/* Package Grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {Array(8).fill(null).map((_, i) => (
                <div key={i} className="glass-card overflow-hidden">
                  <div className="h-52 skeleton" />
                  <div className="p-5 space-y-3">
                    <div className="h-5 skeleton w-3/4" />
                    <div className="h-4 skeleton w-1/2" />
                    <div className="h-6 skeleton w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : packages.length === 0 ? (
            <div className="text-center py-20">
              <div className="text-6xl mb-4">🔍</div>
              <h3 className="text-xl font-bold mb-2">No packages found</h3>
              <p className="text-surface-500 mb-6">Try adjusting your filters or search query.</p>
              <button onClick={clearFilters} className="px-6 py-3 rounded-xl gradient-primary text-white font-medium">
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {packages.map((pkg, i) => {
                  const images = parseJsonField<string[]>(pkg.images, []);
                  const mainImage = (Array.isArray(images) && images.length > 0 && typeof images[0] === 'string' && images[0].startsWith('http'))
                    ? images[0]
                    : typeof pkg.images === 'string' && pkg.images.startsWith('http')
                    ? pkg.images
                    : 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800';

                  return (
                    <motion.div
                      key={pkg.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                    >
                      <Link href={`/packages/${pkg.slug}`} className="glass-card overflow-hidden group block h-full">
                        <div className="relative h-52 overflow-hidden bg-surface-200 dark:bg-surface-800">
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
                            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-rose-500 text-white text-xs font-bold shadow-md">
                              {Math.round((1 - pkg.price / pkg.originalPrice) * 100)}% OFF
                            </span>
                          )}
                          
                          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-black/50 backdrop-blur-sm text-white text-xs font-medium">
                            {pkg.category?.toLowerCase().replace('_', ' ')}
                          </span>

                          <div className="absolute bottom-3 left-3 right-3">
                            <p className="text-white/90 text-xs font-medium flex items-center gap-1 drop-shadow-sm">
                              <MapPin className="w-3.5 h-3.5 text-accent-400" />
                              {pkg.destination}
                            </p>
                          </div>
                        </div>

                      <div className="p-5">
                        <h3 className="font-bold text-lg mb-2 line-clamp-2 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                          {pkg.title}
                        </h3>
                        <p className="text-surface-500 text-sm line-clamp-2 mb-4">{pkg.shortDesc || pkg.description}</p>
                        
                        <div className="flex items-center justify-between pt-3 border-t border-surface-100 dark:border-surface-800">
                          <div>
                            <p className="text-xl font-bold text-primary-600 dark:text-primary-400">
                              {formatCurrency(pkg.price)}
                            </p>
                            {pkg.originalPrice && (
                              <p className="text-xs text-surface-400 line-through">{formatCurrency(pkg.originalPrice)}</p>
                            )}
                          </div>
                          <div className="text-right">
                            <div className="flex items-center gap-1 text-accent-500">
                              <Star className="w-4 h-4 fill-current" />
                              <span className="font-semibold text-sm">{pkg.rating?.toFixed(1)}</span>
                            </div>
                            <p className="text-xs text-surface-400 flex items-center gap-1 mt-0.5">
                              <Clock className="w-3 h-3" /> {pkg.duration} days
                            </p>
                          </div>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center items-center gap-2 mt-12">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-4 py-2 rounded-xl border border-surface-200 dark:border-surface-700 disabled:opacity-50 hover:bg-surface-50 dark:hover:bg-surface-800 transition-colors"
                  >
                    Previous
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).slice(
                    Math.max(0, page - 3),
                    Math.min(totalPages, page + 2)
                  ).map((p) => (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`w-10 h-10 rounded-xl font-medium transition-all ${
                        p === page
                          ? 'gradient-primary text-white shadow-lg shadow-primary-500/25'
                          : 'border border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-800'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="px-4 py-2 rounded-xl border border-surface-200 dark:border-surface-700 disabled:opacity-50 hover:bg-surface-50 dark:hover:bg-surface-800 transition-colors"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
