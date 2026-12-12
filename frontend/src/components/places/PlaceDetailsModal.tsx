'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Star, MapPin, Clock, Phone, Globe, ExternalLink,
  ChevronLeft, ChevronRight, Navigation2,
} from 'lucide-react';
import api from '@/lib/api';
import { getPlaceFallbackImage } from './PlaceCard';

interface PlaceDetails {
  placeId: string;
  name: string;
  address: string;
  rating: number;
  totalRatings: number;
  types: string[];
  photo: string | null;
  coordinates: { lat: number; lng: number };
  phone?: string;
  website?: string;
  reviews?: Array<{
    author: string;
    rating: number;
    text: string;
    time: string;
  }>;
  openingHours?: string[];
  photos: string[];
  priceLevel?: number;
}

interface PlaceDetailsModalProps {
  placeId: string | null;
  onClose: () => void;
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`w-3.5 h-3.5 ${
            i <= Math.floor(rating)
              ? 'text-amber-500 fill-amber-500'
              : i <= Math.ceil(rating) && rating % 1 >= 0.5
                ? 'text-amber-500 fill-amber-500/50'
                : 'text-surface-300 dark:text-surface-600'
          }`}
        />
      ))}
    </div>
  );
}

export function PlaceDetailsModal({ placeId, onClose }: PlaceDetailsModalProps) {
  const [details, setDetails] = useState<PlaceDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);

  useEffect(() => {
    if (!placeId) {
      setDetails(null);
      return;
    }

    setLoading(true);
    setPhotoIndex(0);
    api
      .get<any>(`/places/details/${placeId}`)
      .then((res) => setDetails(res.data))
      .catch(() => setDetails(null))
      .finally(() => setLoading(false));
  }, [placeId]);

  const prevPhoto = () => {
    if (details?.photos) {
      setPhotoIndex((i) => (i > 0 ? i - 1 : details.photos.length - 1));
    }
  };

  const nextPhoto = () => {
    if (details?.photos) {
      setPhotoIndex((i) => (i < details.photos.length - 1 ? i + 1 : 0));
    }
  };

  return (
    <AnimatePresence>
      {placeId && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-lg bg-surface-50 dark:bg-surface-950 shadow-2xl overflow-y-auto"
          >
            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 z-10 p-2 rounded-xl bg-black/30 backdrop-blur-sm text-white hover:bg-black/50 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {loading ? (
              <div className="flex items-center justify-center h-full">
                <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin" />
              </div>
            ) : details ? (
              <div>
                {/* Photo Gallery */}
                {(() => {
                  const fallbackImg = getPlaceFallbackImage(details.types);
                  const hasPhotos = details.photos && details.photos.length > 0;
                  const currentPhoto = hasPhotos ? details.photos[photoIndex] : (details.photo || fallbackImg);

                  return (
                    <div className="relative h-72 overflow-hidden bg-surface-200 dark:bg-surface-800">
                      <img
                        src={currentPhoto}
                        alt={details.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.currentTarget as HTMLImageElement;
                          if (target.src !== fallbackImg) {
                            target.src = fallbackImg;
                          }
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                      {hasPhotos && details.photos.length > 1 && (
                        <>
                          <button
                            onClick={prevPhoto}
                            className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/40 backdrop-blur-sm text-white hover:bg-black/60 transition-colors"
                          >
                            <ChevronLeft className="w-5 h-5" />
                          </button>
                          <button
                            onClick={nextPhoto}
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/40 backdrop-blur-sm text-white hover:bg-black/60 transition-colors"
                          >
                            <ChevronRight className="w-5 h-5" />
                          </button>
                          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
                            {details.photos.slice(0, 10).map((_, i) => (
                              <button
                                key={i}
                                onClick={() => setPhotoIndex(i)}
                                className={`w-2 h-2 rounded-full transition-all ${
                                  i === photoIndex ? 'bg-white w-4' : 'bg-white/50'
                                }`}
                              />
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })()}

                {/* Details Content */}
                <div className="p-6 space-y-5">
                  {/* Name & Rating */}
                  <div>
                    <h2 className="text-2xl font-bold font-heading">{details.name}</h2>
                    <div className="flex items-center gap-3 mt-2">
                      {details.rating > 0 && (
                        <div className="flex items-center gap-1.5">
                          <StarRating rating={details.rating} />
                          <span className="text-sm font-bold text-amber-600 dark:text-amber-400">
                            {details.rating}
                          </span>
                          <span className="text-xs text-surface-400">
                            ({details.totalRatings.toLocaleString()} reviews)
                          </span>
                        </div>
                      )}
                      {details.priceLevel && (
                        <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                          {'₹'.repeat(details.priceLevel)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Address */}
                  <div className="flex items-start gap-3 text-sm">
                    <MapPin className="w-4 h-4 text-primary-500 mt-0.5 shrink-0" />
                    <p className="text-surface-600 dark:text-surface-400">{details.address}</p>
                  </div>

                  {/* Contact Info */}
                  <div className="flex flex-wrap gap-3">
                    {details.phone && (
                      <a
                        href={`tel:${details.phone}`}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 text-sm font-medium hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors"
                      >
                        <Phone className="w-4 h-4" />
                        {details.phone}
                      </a>
                    )}
                    {details.website && (
                      <a
                        href={details.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 text-sm font-medium hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors"
                      >
                        <Globe className="w-4 h-4" />
                        Website
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${details.coordinates.lat},${details.coordinates.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl gradient-primary text-white text-sm font-bold shadow-md shadow-primary-500/20 hover:shadow-primary-500/40 hover:scale-105 transition-all"
                    >
                      <Navigation2 className="w-4 h-4" />
                      Get Directions
                    </a>
                  </div>

                  {/* Opening Hours */}
                  {details.openingHours && details.openingHours.length > 0 && (
                    <div>
                      <h3 className="text-sm font-bold mb-2 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-primary-500" />
                        Opening Hours
                      </h3>
                      <div className="space-y-1 pl-6">
                        {details.openingHours.map((hour, i) => (
                          <p
                            key={i}
                            className={`text-xs ${
                              hour.includes(
                                new Date().toLocaleDateString('en-US', { weekday: 'long' })
                              )
                                ? 'font-bold text-primary-600 dark:text-primary-400'
                                : 'text-surface-500'
                            }`}
                          >
                            {hour}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Reviews */}
                  {details.reviews && details.reviews.length > 0 && (
                    <div>
                      <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                        <Star className="w-4 h-4 text-amber-500" />
                        Reviews ({details.reviews.length})
                      </h3>
                      <div className="space-y-3">
                        {details.reviews.slice(0, 5).map((review, i) => (
                          <div
                            key={i}
                            className="p-3 rounded-xl bg-surface-100 dark:bg-surface-900 border border-surface-200 dark:border-surface-800"
                          >
                            <div className="flex items-center justify-between mb-1.5">
                              <p className="text-xs font-bold">{review.author}</p>
                              <StarRating rating={review.rating} />
                            </div>
                            <p className="text-xs text-surface-600 dark:text-surface-400 line-clamp-3">
                              {review.text}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full gap-3">
                <MapPin className="w-12 h-12 text-surface-300" />
                <p className="text-surface-500">Place details not available</p>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
