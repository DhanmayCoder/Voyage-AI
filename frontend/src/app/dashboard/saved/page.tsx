'use client';

import { useState, useEffect } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { Bookmark, MapPin, Star, Trash2, ChevronRight, ExternalLink } from 'lucide-react';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import Link from 'next/link';

export default function SavedPlacesPage() {
  const { isAuthenticated } = useAuthStore();
  const [places, setPlaces] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isAuthenticated) {
      api.get<any>('/users/saved-places').then(res => {
        setPlaces(res.data || []);
        setLoading(false);
      }).catch(() => setLoading(false));
    }
  }, [isAuthenticated]);

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/users/saved-places/${id}`);
      setPlaces(prev => prev.filter(p => p.id !== id));
      toast.success('Place removed');
    } catch {
      toast.error('Failed to remove');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center">
        <Link href="/auth/login" className="px-6 py-3 rounded-xl gradient-primary text-white font-bold">Sign In</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-20 bg-surface-50 dark:bg-surface-950">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center gap-2 mb-2 text-sm text-surface-400">
          <Link href="/dashboard" className="hover:text-primary-500">Dashboard</Link>
          <ChevronRight className="w-3 h-3" />
          <span>Saved Places</span>
        </div>
        <h1 className="text-3xl font-bold font-heading mb-8">Saved Places</h1>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array(6).fill(null).map((_, i) => <div key={i} className="h-48 skeleton rounded-2xl" />)}
          </div>
        ) : places.length === 0 ? (
          <div className="text-center py-20 glass-card rounded-2xl">
            <Bookmark className="w-12 h-12 mx-auto mb-4 text-surface-300" />
            <h2 className="text-xl font-bold mb-2">No saved places</h2>
            <p className="text-surface-500 mb-6">Discover and save your favorite destinations.</p>
            <Link href="/destinations" className="px-6 py-3 rounded-xl gradient-primary text-white font-bold">Explore</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {places.map((place) => (
              <div key={place.id} className="glass-card overflow-hidden group">
                {place.imageUrl && (
                  <div className="h-36 overflow-hidden">
                    <img src={place.imageUrl} alt={place.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  </div>
                )}
                <div className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-bold">{place.name}</h3>
                      <p className="text-sm text-surface-400 flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {place.address || place.type}
                      </p>
                      {place.rating && (
                        <div className="flex items-center gap-1 mt-1">
                          <Star className="w-3.5 h-3.5 text-accent-500 fill-current" />
                          <span className="text-sm font-medium">{place.rating}</span>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => handleDelete(place.id)}
                      className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20 text-surface-400 hover:text-rose-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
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
