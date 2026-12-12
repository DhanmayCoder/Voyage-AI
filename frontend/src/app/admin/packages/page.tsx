'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package, Search, Plus, Edit3, Trash2, Eye, EyeOff, Star, ChevronLeft, ChevronRight,
  MapPin, Clock, Users, Loader2, X, Save, Upload,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { formatCurrency, formatDate, parseJsonField } from '@/lib/utils';
import { CATEGORIES, REGIONS } from '@/lib/constants';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import Link from 'next/link';

interface PackageFormData {
  title: string;
  slug: string;
  destination: string;
  country: string;
  description: string;
  shortDesc: string;
  price: number;
  originalPrice: number;
  duration: number;
  maxGroupSize: number;
  category: string;
  region: string;
  difficulty: string;
  images: string[];
  highlights: string[];
  includes: string[];
  excludes: string[];
  isFeatured: boolean;
  isActive: boolean;
}

const emptyForm: PackageFormData = {
  title: '', slug: '', destination: '', country: '', description: '', shortDesc: '',
  price: 0, originalPrice: 0, duration: 1, maxGroupSize: 20,
  category: 'ADVENTURE', region: 'ASIA', difficulty: 'moderate',
  images: [], highlights: [], includes: [], excludes: [],
  isFeatured: false, isActive: true,
};

export default function AdminPackagesPage() {
  const { user, isAuthenticated } = useAuthStore();
  const [packages, setPackages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PackageFormData>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [tempInput, setTempInput] = useState({ highlights: '', includes: '', excludes: '', images: '' });
  const limit = 10;

  const fetchPackages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<any>('/packages', { page, limit, search, showAll: true });
      setPackages(res.data || []);
      setTotal(res.pagination?.total || 0);
    } catch {
      toast.error('Failed to load packages');
    }
    setLoading(false);
  }, [page, search]);

  useEffect(() => {
    if (isAuthenticated && user?.role === 'ADMIN') fetchPackages();
  }, [isAuthenticated, user, fetchPackages]);

  const generateSlug = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

  const openCreate = () => {
    setForm(emptyForm);
    setEditingId(null);
    setTempInput({ highlights: '', includes: '', excludes: '', images: '' });
    setShowModal(true);
  };

  const openEdit = (pkg: any) => {
    setForm({
      title: pkg.title, slug: pkg.slug, destination: pkg.destination, country: pkg.country,
      description: pkg.description, shortDesc: pkg.shortDesc || '',
      price: pkg.price, originalPrice: pkg.originalPrice || 0,
      duration: pkg.duration, maxGroupSize: pkg.maxGroupSize,
      category: pkg.category, region: pkg.region, difficulty: pkg.difficulty || 'moderate',
      images: pkg.images || [], highlights: pkg.highlights || [],
      includes: pkg.includes || [], excludes: pkg.excludes || [],
      isFeatured: pkg.isFeatured, isActive: pkg.isActive,
    });
    setEditingId(pkg.id);
    setTempInput({ highlights: '', includes: '', excludes: '', images: '' });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.title || !form.destination || !form.price) {
      toast.error('Title, destination, and price are required');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, slug: form.slug || generateSlug(form.title) };
      if (editingId) {
        await api.put(`/packages/${editingId}`, payload);
        toast.success('Package updated');
      } else {
        await api.post('/packages', payload);
        toast.success('Package created');
      }
      setShowModal(false);
      fetchPackages();
    } catch (err: any) {
      toast.error(err.message || 'Save failed');
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this package permanently?')) return;
    try {
      await api.delete(`/packages/${id}`);
      toast.success('Package deleted');
      fetchPackages();
    } catch {
      toast.error('Delete failed');
    }
  };

  const addToArray = (field: 'highlights' | 'includes' | 'excludes' | 'images') => {
    const value = tempInput[field].trim();
    if (!value) return;
    setForm(prev => ({ ...prev, [field]: [...prev[field], value] }));
    setTempInput(prev => ({ ...prev, [field]: '' }));
  };

  const removeFromArray = (field: 'highlights' | 'includes' | 'excludes' | 'images', index: number) => {
    setForm(prev => ({ ...prev, [field]: prev[field].filter((_, i) => i !== index) }));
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

  return (
    <div className="min-h-screen pt-20 bg-surface-50 dark:bg-surface-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 mb-2 text-sm text-surface-400">
          <Link href="/admin" className="hover:text-primary-500">Admin</Link>
          <ChevronRight className="w-3 h-3" />
          <span>Packages</span>
        </div>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold font-heading flex items-center gap-2">
              <Package className="w-6 h-6 text-primary-500" /> Package Management
            </h1>
            <p className="text-surface-500 text-sm mt-1">{total} packages total</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search packages..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:border-primary-500 focus:outline-none"
              />
            </div>
            <button
              onClick={openCreate}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-primary text-white font-bold text-sm shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 transition-all"
            >
              <Plus className="w-4 h-4" /> Add Package
            </button>
          </div>
        </div>

        {/* Package Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array(6).fill(null).map((_, i) => <div key={i} className="h-72 skeleton rounded-2xl" />)}
          </div>
        ) : packages.length === 0 ? (
          <div className="text-center py-20 glass-card rounded-2xl">
            <Package className="w-12 h-12 mx-auto mb-4 text-surface-300" />
            <h3 className="text-lg font-bold mb-1">No packages found</h3>
            <p className="text-surface-500 text-sm mb-4">Create your first travel package.</p>
            <button onClick={openCreate} className="px-6 py-3 rounded-xl gradient-primary text-white font-bold">
              <Plus className="w-4 h-4 inline mr-2" /> Create Package
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {packages.map((pkg, i) => (
              <motion.div
                key={pkg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="glass-card overflow-hidden group"
              >
                <div className="relative h-44 overflow-hidden bg-surface-200 dark:bg-surface-800">
                  <img
                    src={parseJsonField<string[]>(pkg.images, [])[0] || (typeof pkg.images === 'string' && pkg.images.startsWith('http') ? pkg.images : 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800')}
                    alt={pkg.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute top-3 left-3 flex gap-2">
                    {pkg.isFeatured && (
                      <span className="px-2 py-1 rounded-lg bg-accent-500 text-white text-xs font-bold flex items-center gap-1">
                        <Star className="w-3 h-3" /> Featured
                      </span>
                    )}
                    {!pkg.isActive && (
                      <span className="px-2 py-1 rounded-lg bg-surface-800/80 text-white text-xs font-bold flex items-center gap-1">
                        <EyeOff className="w-3 h-3" /> Inactive
                      </span>
                    )}
                  </div>
                  <div className="absolute bottom-3 left-3">
                    <p className="text-white font-bold leading-tight">{pkg.title}</p>
                    <p className="text-white/70 text-xs flex items-center gap-1"><MapPin className="w-3 h-3" />{pkg.destination}</p>
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="text-lg font-bold text-primary-600 dark:text-primary-400">{formatCurrency(pkg.price)}</p>
                      <div className="flex items-center gap-3 text-xs text-surface-400">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{pkg.duration}d</span>
                        <span className="flex items-center gap-1"><Star className="w-3 h-3 text-accent-500" />{pkg.rating}</span>
                        <span className="flex items-center gap-1"><Users className="w-3 h-3" />{pkg.maxGroupSize}</span>
                      </div>
                    </div>
                    <span className="px-2 py-1 rounded-lg bg-surface-100 dark:bg-surface-800 text-xs font-medium">{pkg.category}</span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => openEdit(pkg)}
                      className="flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-lg border border-surface-200 dark:border-surface-700 text-sm hover:bg-surface-50 dark:hover:bg-surface-800 transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      onClick={() => handleDelete(pkg.id)}
                      className="px-3 py-2 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-500 text-sm hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {Math.ceil(total / limit) > 1 && (
          <div className="flex items-center justify-center gap-2 mt-8">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-2 rounded-lg border border-surface-200 dark:border-surface-700 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
            <span className="text-sm font-medium px-3">{page} / {Math.ceil(total / limit)}</span>
            <button onClick={() => setPage(p => Math.min(Math.ceil(total / limit), p + 1))} disabled={page === Math.ceil(total / limit)} className="p-2 rounded-lg border border-surface-200 dark:border-surface-700 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 overflow-y-auto"
          >
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowModal(false)} />
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.97 }}
              className="relative w-full max-w-3xl bg-surface-50 dark:bg-surface-950 rounded-2xl shadow-2xl border border-surface-200 dark:border-surface-800 mb-20"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-surface-200 dark:border-surface-800">
                <h2 className="text-xl font-bold font-heading">
                  {editingId ? 'Edit Package' : 'Create New Package'}
                </h2>
                <button onClick={() => setShowModal(false)} className="p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-5 max-h-[60vh] overflow-y-auto">
                {/* Title & Slug */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Title *</label>
                    <input
                      value={form.title}
                      onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value, slug: generateSlug(e.target.value) }))}
                      className="w-full px-4 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:border-primary-500 focus:outline-none"
                      placeholder="Bali Adventure Package"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Slug</label>
                    <input
                      value={form.slug}
                      onChange={(e) => setForm(prev => ({ ...prev, slug: e.target.value }))}
                      className="w-full px-4 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:border-primary-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Destination & Country */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Destination *</label>
                    <input value={form.destination} onChange={(e) => setForm(prev => ({ ...prev, destination: e.target.value }))} className="w-full px-4 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:border-primary-500 focus:outline-none" placeholder="Bali" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Country</label>
                    <input value={form.country} onChange={(e) => setForm(prev => ({ ...prev, country: e.target.value }))} className="w-full px-4 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:border-primary-500 focus:outline-none" placeholder="Indonesia" />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium mb-1">Description</label>
                  <textarea value={form.description} onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))} rows={3} className="w-full px-4 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:border-primary-500 focus:outline-none resize-none" />
                </div>

                {/* Price, Duration, Group */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Price (₹) *</label>
                    <input type="number" value={form.price} onChange={(e) => setForm(prev => ({ ...prev, price: Number(e.target.value) }))} className="w-full px-4 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:border-primary-500 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Original Price</label>
                    <input type="number" value={form.originalPrice} onChange={(e) => setForm(prev => ({ ...prev, originalPrice: Number(e.target.value) }))} className="w-full px-4 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:border-primary-500 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Duration (days)</label>
                    <input type="number" value={form.duration} onChange={(e) => setForm(prev => ({ ...prev, duration: Number(e.target.value) }))} className="w-full px-4 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:border-primary-500 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Max Group</label>
                    <input type="number" value={form.maxGroupSize} onChange={(e) => setForm(prev => ({ ...prev, maxGroupSize: Number(e.target.value) }))} className="w-full px-4 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:border-primary-500 focus:outline-none" />
                  </div>
                </div>

                {/* Category, Region, Difficulty */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Category</label>
                    <select value={form.category} onChange={(e) => setForm(prev => ({ ...prev, category: e.target.value }))} className="w-full px-4 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:border-primary-500 focus:outline-none">
                      {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.icon} {c.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Region</label>
                    <select value={form.region} onChange={(e) => setForm(prev => ({ ...prev, region: e.target.value }))} className="w-full px-4 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:border-primary-500 focus:outline-none">
                      {REGIONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Difficulty</label>
                    <select value={form.difficulty} onChange={(e) => setForm(prev => ({ ...prev, difficulty: e.target.value }))} className="w-full px-4 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:border-primary-500 focus:outline-none">
                      <option value="easy">Easy</option>
                      <option value="moderate">Moderate</option>
                      <option value="challenging">Challenging</option>
                    </select>
                  </div>
                </div>

                {/* Array Fields: Images */}
                {(['images', 'highlights', 'includes', 'excludes'] as const).map((field) => (
                  <div key={field}>
                    <label className="block text-sm font-medium mb-1 capitalize">{field}</label>
                    <div className="flex gap-2 mb-2">
                      <input
                        value={tempInput[field]}
                        onChange={(e) => setTempInput(prev => ({ ...prev, [field]: e.target.value }))}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addToArray(field))}
                        className="flex-1 px-4 py-2 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:border-primary-500 focus:outline-none"
                        placeholder={field === 'images' ? 'Image URL...' : `Add ${field.slice(0, -1)}...`}
                      />
                      <button onClick={() => addToArray(field)} className="px-4 py-2 rounded-xl border border-surface-200 dark:border-surface-700 text-sm hover:bg-surface-50 dark:hover:bg-surface-800">Add</button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {form[field].map((item, i) => (
                        <span key={i} className="flex items-center gap-1 px-3 py-1 rounded-full bg-surface-100 dark:bg-surface-800 text-xs">
                          {field === 'images' ? `Image ${i + 1}` : item}
                          <button onClick={() => removeFromArray(field, i)} className="hover:text-rose-500"><X className="w-3 h-3" /></button>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}

                {/* Toggles */}
                <div className="flex items-center gap-6">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm(prev => ({ ...prev, isFeatured: e.target.checked }))} className="w-4 h-4 rounded accent-primary-500" />
                    <span className="text-sm font-medium">Featured</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.isActive} onChange={(e) => setForm(prev => ({ ...prev, isActive: e.target.checked }))} className="w-4 h-4 rounded accent-primary-500" />
                    <span className="text-sm font-medium">Active</span>
                  </label>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-3 p-6 border-t border-surface-200 dark:border-surface-800">
                <button onClick={() => setShowModal(false)} className="px-5 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 text-sm font-medium hover:bg-surface-50 dark:hover:bg-surface-800">
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl gradient-primary text-white font-bold text-sm shadow-lg shadow-primary-500/25 disabled:opacity-50"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {editingId ? 'Update' : 'Create'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
