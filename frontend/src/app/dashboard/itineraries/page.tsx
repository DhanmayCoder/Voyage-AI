'use client';

import { useState, useEffect } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { Sparkles, MapPin, Clock, Trash2, ChevronRight } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import Link from 'next/link';

export default function ItinerariesPage() {
  const { isAuthenticated } = useAuthStore();
  const [itineraries, setItineraries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isAuthenticated) {
      api.get<any>('/itineraries').then(res => {
        setItineraries(res.data || []);
        setLoading(false);
      }).catch(() => setLoading(false));
    }
  }, [isAuthenticated]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this itinerary?')) return;
    try {
      await api.delete(`/itineraries/${id}`);
      setItineraries(prev => prev.filter(i => i.id !== id));
      toast.success('Itinerary deleted');
    } catch {
      toast.error('Failed to delete');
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
          <span>AI Itineraries</span>
        </div>
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold font-heading">AI Itineraries</h1>
          <Link href="/planner" className="flex items-center gap-2 px-4 py-2 rounded-xl gradient-primary text-white font-medium text-sm">
            <Sparkles className="w-4 h-4" /> New Plan
          </Link>
        </div>

        {loading ? (
          <div className="space-y-4">
            {Array(3).fill(null).map((_, i) => <div key={i} className="h-28 skeleton rounded-2xl" />)}
          </div>
        ) : itineraries.length === 0 ? (
          <div className="text-center py-20 glass-card rounded-2xl">
            <Sparkles className="w-12 h-12 mx-auto mb-4 text-surface-300" />
            <h2 className="text-xl font-bold mb-2">No itineraries yet</h2>
            <p className="text-surface-500 mb-6">Let AI plan your perfect trip!</p>
            <Link href="/planner" className="px-6 py-3 rounded-xl gradient-primary text-white font-bold">
              Start Planning
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {itineraries.map((itin) => (
              <div key={itin.id} className="glass-card p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-bold text-lg mb-1">{itin.title}</h3>
                    <div className="flex flex-wrap gap-4 text-sm text-surface-500">
                      <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {itin.destination}</span>
                      <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {itin.duration} days</span>
                      <span className="flex items-center gap-1"><Sparkles className="w-3.5 h-3.5 text-primary-500" /> AI Generated</span>
                    </div>
                    {itin.interests?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {itin.interests.slice(0, 5).map((interest: string, j: number) => (
                          <span key={j} className="px-2.5 py-0.5 rounded-full bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 text-xs">
                            {interest}
                          </span>
                        ))}
                      </div>
                    )}
                    <p className="text-xs text-surface-400 mt-3">Created {formatDate(itin.createdAt)}</p>
                  </div>
                  <button
                    onClick={() => handleDelete(itin.id)}
                    className="p-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20 text-surface-400 hover:text-rose-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
