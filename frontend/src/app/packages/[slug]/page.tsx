'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  MapPin, Star, Clock, Users, ChevronRight, Check, X, Calendar,
  Heart, Share2, Shield, Phone, Sparkles,
} from 'lucide-react';
import { formatCurrency, formatDate, parseJsonField } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { BookingModal } from '@/components/booking/BookingModal';
import { DatePicker } from '@/components/ui/DatePicker';
import { InteractiveMap } from '@/components/maps/InteractiveMap';

export default function PackageDetailPage() {
  const params = useParams();
  const slug = params.slug as string;
  const [pkg, setPkg] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [showBooking, setShowBooking] = useState(false);
  const [travelers, setTravelers] = useState(1);
  const [startDate, setStartDate] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (slug) {
      api.get<any>(`/packages/slug/${slug}`).then(res => {
        const data = res.data;
        // Parse JSON string fields from the database
        data.images = parseJsonField<string[]>(data.images, []);
        data.highlights = parseJsonField<string[]>(data.highlights, []);
        data.includes = parseJsonField<string[]>(data.includes, []);
        data.excludes = parseJsonField<string[]>(data.excludes, []);
        data.itinerary = parseJsonField<any[]>(data.itinerary, []);
        data.coordinates = parseJsonField<any>(data.coordinates, null);
        setPkg(data);
        setLoading(false);
      }).catch(() => setLoading(false));
    }
  }, [slug]);

  const handleBooking = () => {
    if (!isAuthenticated) {
      toast.error('Please sign in to book');
      return;
    }
    if (!startDate) {
      toast.error('Please select a start date');
      return;
    }

    setShowBooking(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-20">
        <div className="mx-auto max-w-7xl px-4 py-12">
          <div className="h-96 skeleton rounded-2xl mb-8" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              <div className="h-8 skeleton w-3/4" />
              <div className="h-4 skeleton w-1/2" />
              <div className="h-32 skeleton" />
            </div>
            <div className="h-64 skeleton rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!pkg) {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🔍</div>
          <h2 className="text-2xl font-bold mb-2">Package Not Found</h2>
          <Link href="/packages" className="text-primary-600 hover:underline">Browse all packages</Link>
        </div>
      </div>
    );
  }

  const totalPrice = pkg.price * travelers;

  return (
    <div className="min-h-screen pt-20">
      {/* Image Gallery */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 h-[500px]">
          <div className="relative rounded-2xl overflow-hidden cursor-pointer group bg-surface-200 dark:bg-surface-800">
            <img
              src={pkg.images?.[selectedImage] || pkg.images?.[0] || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800'}
              alt={pkg.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800';
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
          </div>
          <div className="hidden lg:grid grid-cols-2 gap-4">
            {(pkg.images || []).slice(1, 5).map((img: string, i: number) => (
              <div
                key={i}
                className="relative rounded-2xl overflow-hidden cursor-pointer group bg-surface-200 dark:bg-surface-800"
                onClick={() => setSelectedImage(i + 1)}
              >
                <img 
                  src={img} 
                  alt="" 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800';
                  }}
                />
                {i === 3 && pkg.images.length > 5 && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <span className="text-white text-xl font-bold">+{pkg.images.length - 5} more</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Left — Details */}
          <div className="lg:col-span-2 space-y-8">
            {/* Header */}
            <div>
              <div className="flex items-center gap-2 text-sm text-surface-500 mb-2">
                <Link href="/packages" className="hover:text-primary-600">Packages</Link>
                <ChevronRight className="w-3 h-3" />
                <span>{pkg.category?.toLowerCase()}</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold font-heading mb-3">{pkg.title}</h1>
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <span className="flex items-center gap-1 text-surface-500">
                  <MapPin className="w-4 h-4 text-primary-500" /> {pkg.destination}, {pkg.country}
                </span>
                <span className="flex items-center gap-1 text-accent-500">
                  <Star className="w-4 h-4 fill-current" /> {pkg.rating?.toFixed(1)} ({pkg.reviewCount} reviews)
                </span>
                <span className="flex items-center gap-1 text-surface-500">
                  <Clock className="w-4 h-4" /> {pkg.duration} days
                </span>
                <span className="flex items-center gap-1 text-surface-500">
                  <Users className="w-4 h-4" /> Max {pkg.maxGroupSize} people
                </span>
              </div>
            </div>

            {/* Description */}
            <div className="glass-card p-6">
              <h2 className="text-xl font-bold font-heading mb-3">About This Trip</h2>
              <p className="text-surface-600 dark:text-surface-300 leading-relaxed">{pkg.description}</p>
            </div>

            {/* Highlights */}
            {pkg.highlights?.length > 0 && (
              <div className="glass-card p-6">
                <h2 className="text-xl font-bold font-heading mb-4">Highlights</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {pkg.highlights.map((h: string, i: number) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center text-white flex-shrink-0">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <span className="text-sm">{h}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Itinerary */}
            {pkg.itinerary?.length > 0 && (
              <div className="glass-card p-6">
                <h2 className="text-xl font-bold font-heading mb-6">Day-by-Day Itinerary</h2>
                <div className="space-y-4">
                  {pkg.itinerary.map((day: any, i: number) => (
                    <motion.details
                      key={i}
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.05 }}
                      className="group border border-surface-200 dark:border-surface-700 rounded-xl overflow-hidden"
                    >
                      <summary className="flex items-center gap-4 p-4 cursor-pointer hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors list-none">
                        <div className="w-10 h-10 rounded-xl gradient-primary text-white flex items-center justify-center font-bold text-sm flex-shrink-0">
                          {day.day}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold">{day.title}</p>
                          <p className="text-sm text-surface-500 line-clamp-1">{day.description}</p>
                        </div>
                        <ChevronRight className="w-5 h-5 text-surface-400 group-open:rotate-90 transition-transform" />
                      </summary>
                      <div className="px-4 pb-4 pt-2 border-t border-surface-100 dark:border-surface-800">
                        <p className="text-surface-600 dark:text-surface-300 mb-3">{day.description}</p>
                        {day.activities?.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {day.activities.map((activity: string, j: number) => (
                              <span key={j} className="px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 text-xs font-medium">
                                {activity}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </motion.details>
                  ))}
                </div>
              </div>
            )}

            {/* Destination Map */}
            {pkg.destination && (
              <div className="glass-card p-6">
                <h2 className="text-xl font-bold font-heading mb-4 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-primary-500" /> Destination & Local Hotspots
                </h2>
                <InteractiveMap
                  center={pkg.coordinates || undefined}
                  markers={
                    pkg.coordinates
                      ? [
                          {
                            id: 'pkg-main',
                            lat: pkg.coordinates.lat,
                            lng: pkg.coordinates.lng,
                            title: pkg.destination,
                            type: 'tourist_attraction',
                            info: `${pkg.duration} Days Tour Destination`,
                          },
                        ]
                      : []
                  }
                  zoom={12}
                  height="340px"
                  showCategoryFilters={true}
                />
              </div>
            )}

            {/* Includes / Excludes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {pkg.includes?.length > 0 && (
                <div className="glass-card p-6">
                  <h3 className="font-bold text-lg mb-4 text-emerald-600 dark:text-emerald-400">What&apos;s Included</h3>
                  <ul className="space-y-2">
                    {pkg.includes.map((item: string, i: number) => (
                      <li key={i} className="flex items-center gap-2 text-sm">
                        <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {pkg.excludes?.length > 0 && (
                <div className="glass-card p-6">
                  <h3 className="font-bold text-lg mb-4 text-rose-600 dark:text-rose-400">What&apos;s Not Included</h3>
                  <ul className="space-y-2">
                    {pkg.excludes.map((item: string, i: number) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-surface-500">
                        <X className="w-4 h-4 text-rose-400 flex-shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Reviews */}
            {pkg.reviews?.length > 0 && (
              <div className="glass-card p-6">
                <h2 className="text-xl font-bold font-heading mb-6">Reviews</h2>
                <div className="space-y-4">
                  {pkg.reviews.map((review: any) => (
                    <div key={review.id} className="border-b border-surface-100 dark:border-surface-800 pb-4 last:border-0">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-full gradient-primary text-white flex items-center justify-center text-sm font-bold">
                          {review.user?.name?.[0] || '?'}
                        </div>
                        <div>
                          <p className="font-semibold text-sm">{review.user?.name}</p>
                          <div className="flex items-center gap-1">
                            {Array(5).fill(0).map((_, i) => (
                              <Star key={i} className={`w-3 h-3 ${i < review.rating ? 'text-accent-500 fill-current' : 'text-surface-300'}`} />
                            ))}
                          </div>
                        </div>
                      </div>
                      {review.title && <p className="font-semibold text-sm mb-1">{review.title}</p>}
                      <p className="text-surface-500 text-sm">{review.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right — Booking Card */}
          <div className="lg:col-span-1">
            <div className="glass-card p-6 sticky top-24">
              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-3xl font-bold text-primary-600 dark:text-primary-400">
                  {formatCurrency(pkg.price)}
                </span>
                <span className="text-surface-400 text-sm">/ person</span>
              </div>
              {pkg.originalPrice && pkg.originalPrice > pkg.price && (
                <p className="text-sm text-surface-400 line-through mb-4">
                  {formatCurrency(pkg.originalPrice)}
                </p>
              )}

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium mb-1">Start Date</label>
                  <DatePicker
                    value={startDate}
                    onChange={(date) => setStartDate(date)}
                    min={new Date().toISOString().split('T')[0]}
                    placeholder="Choose start date"
                    id="pkg-detail-start-date"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Travelers</label>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setTravelers(t => Math.max(1, t - 1))}
                      className="w-10 h-10 rounded-xl border border-surface-200 dark:border-surface-700 flex items-center justify-center hover:bg-surface-50 dark:hover:bg-surface-800"
                    >
                      -
                    </button>
                    <span className="font-bold text-lg w-8 text-center">{travelers}</span>
                    <button
                      onClick={() => setTravelers(t => Math.min(pkg.maxGroupSize, t + 1))}
                      className="w-10 h-10 rounded-xl border border-surface-200 dark:border-surface-700 flex items-center justify-center hover:bg-surface-50 dark:hover:bg-surface-800"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              <div className="border-t border-surface-200 dark:border-surface-700 pt-4 mb-6">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-surface-500">{formatCurrency(pkg.price)} × {travelers} travelers</span>
                  <span>{formatCurrency(totalPrice)}</span>
                </div>
                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span className="text-primary-600 dark:text-primary-400">{formatCurrency(totalPrice)}</span>
                </div>
              </div>

              <button
                onClick={handleBooking}
                disabled={bookingLoading}
                className="w-full py-3.5 rounded-xl gradient-primary text-white font-bold shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 transition-all disabled:opacity-50"
              >
                {bookingLoading ? 'Booking...' : isAuthenticated ? 'Book Now' : 'Sign In to Book'}
              </button>

              <div className="flex items-center gap-2 mt-4 text-xs text-surface-400">
                <Shield className="w-4 h-4" />
                Free cancellation up to 48 hours before
              </div>
            </div>
          </div>
        </div>
      </section>

      {pkg && (
        <BookingModal
          isOpen={showBooking}
          onClose={() => setShowBooking(false)}
          pkg={pkg}
          initialTravelers={travelers}
          initialDate={startDate}
        />
      )}
    </div>
  );
}
