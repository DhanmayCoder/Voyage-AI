'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Loader2, Calendar, MapPin, DollarSign, Clock, Users, User } from 'lucide-react';
import api from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { DraggableItinerary } from '@/components/planner/DraggableItinerary';
import { ExportPDF } from '@/components/planner/ExportPDF';
import { ItineraryMap } from '@/components/planner/ItineraryMap';

export default function PublicItineraryPage() {
  const params = useParams();
  const [itinerary, setItinerary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchItinerary = async () => {
      try {
        const res = await api.get<any>(`/itineraries/public/${params.id}`);
        setItinerary(res.data);
      } catch (err: any) {
        setError('Itinerary not found or is private.');
      } finally {
        setLoading(false);
      }
    };
    if (params.id) {
      fetchItinerary();
    }
  }, [params.id]);

  if (loading) {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    );
  }

  if (error || !itinerary) {
    return (
      <div className="min-h-screen pt-20 flex flex-col items-center justify-center">
        <div className="w-24 h-24 mb-6 rounded-full bg-surface-100 flex items-center justify-center text-4xl">🗺️</div>
        <h2 className="text-2xl font-bold mb-2">Plan Not Found</h2>
        <p className="text-surface-500 mb-6">{error}</p>
        <a href="/planner" className="px-6 py-3 rounded-xl gradient-primary text-white font-bold">
          Create New Plan
        </a>
      </div>
    );
  }

  const content = typeof itinerary.content === 'string' ? JSON.parse(itinerary.content) : itinerary.content;
  const days = content?.days || [];

  return (
    <div className="min-h-screen pt-20 pb-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-3xl sm:text-4xl font-bold font-heading mb-4">{content.title || itinerary.title}</h1>
          <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-surface-500 mb-6">
            <span className="flex items-center gap-1"><MapPin className="w-4 h-4" /> {itinerary.destination}</span>
            <span className="flex items-center gap-1"><Calendar className="w-4 h-4" /> {itinerary.duration} Days</span>
            <span className="flex items-center gap-1"><DollarSign className="w-4 h-4" /> {formatCurrency(itinerary.budget)}</span>
          </div>

          <div className="flex items-center justify-center gap-3">
            {itinerary.user?.image ? (
              <img src={itinerary.user.image} alt={itinerary.user.name} className="w-8 h-8 rounded-full" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-surface-200 flex items-center justify-center">
                <User className="w-4 h-4" />
              </div>
            )}
            <span className="text-sm font-medium">Created by {itinerary.user?.name || 'Traveler'}</span>
          </div>
          
          <div className="mt-8 flex justify-center gap-4">
            <ExportPDF elementId="itinerary-content" title={itinerary.title} variant="primary" />
            <a href="/planner" className="px-6 py-2 rounded-xl border border-surface-200 font-bold hover:bg-surface-50">
              Create Your Own
            </a>
          </div>
        </div>

        <div className="mb-12">
          <ItineraryMap destinations={days.map((d: any) => d.title || itinerary.destination)} />
        </div>

        <div id="itinerary-content">
          <DraggableItinerary
            days={days}
            onUpdate={() => {}} // Read-only on public view
            isEditable={false}
          />
        </div>
      </div>
    </div>
  );
}
