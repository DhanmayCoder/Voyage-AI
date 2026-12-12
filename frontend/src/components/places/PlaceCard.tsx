'use client';

import { motion } from 'framer-motion';
import { Star, MapPin, Clock, DollarSign } from 'lucide-react';

interface PlaceCardProps {
  place: {
    placeId: string;
    name: string;
    address: string;
    rating: number;
    totalRatings: number;
    types: string[];
    photo: string | null;
    coordinates: { lat: number; lng: number };
    openNow?: boolean;
    priceLevel?: number;
  };
  index?: number;
  isActive?: boolean;
  onClick?: () => void;
  onHover?: () => void;
}

const TYPE_ICONS: Record<string, { icon: string; label: string; color: string }> = {
  hotel: { icon: '🏨', label: 'Hotel', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
  lodging: { icon: '🏨', label: 'Hotel', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
  restaurant: { icon: '🍽️', label: 'Restaurant', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
  cafe: { icon: '☕', label: 'Café', color: 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400' },
  tourist_attraction: { icon: '📸', label: 'Attraction', color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400' },
  park: { icon: '🌳', label: 'Park', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
  museum: { icon: '🏛️', label: 'Museum', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' },
  shopping_mall: { icon: '🛍️', label: 'Shopping', color: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400' },
  place_of_worship: { icon: '🛕', label: 'Temple', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' },
};

const CATEGORY_FALLBACK_IMAGES: Record<string, string> = {
  hotel: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&q=80',
  lodging: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&q=80',
  restaurant: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&q=80',
  food: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&q=80',
  cafe: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=600&q=80',
  bakery: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&q=80',
  tourist_attraction: 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?w=600&q=80',
  point_of_interest: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=600&q=80',
  museum: 'https://images.unsplash.com/photo-1565008447742-97f6f38c985c?w=600&q=80',
  park: 'https://images.unsplash.com/photo-1519331379826-f10be5486c6f?w=600&q=80',
  shopping_mall: 'https://images.unsplash.com/photo-1567449303183-ae0d6ed1498e?w=600&q=80',
  store: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=600&q=80',
  place_of_worship: 'https://images.unsplash.com/photo-1548013146-72479768bada?w=600&q=80',
};

export function getPlaceFallbackImage(types: string[] = []): string {
  for (const t of types) {
    if (CATEGORY_FALLBACK_IMAGES[t]) return CATEGORY_FALLBACK_IMAGES[t];
  }
  return 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=600&q=80';
}

function getTypeInfo(types: string[]) {
  for (const type of types) {
    if (TYPE_ICONS[type]) return TYPE_ICONS[type];
  }
  return { icon: '📍', label: 'Place', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' };
}

function getPriceLabel(level?: number) {
  if (!level) return null;
  return '₹'.repeat(level);
}

export function PlaceCard({ place, index = 0, isActive = false, onClick, onHover }: PlaceCardProps) {
  const typeInfo = getTypeInfo(place.types);
  const priceLabel = getPriceLabel(place.priceLevel);
  const fallbackImage = getPlaceFallbackImage(place.types);
  const imageSrc = place.photo || fallbackImage;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.3 }}
      onClick={onClick}
      onMouseEnter={onHover}
      className={`glass-card overflow-hidden cursor-pointer group transition-all duration-300 ${
        isActive
          ? 'ring-2 ring-primary-500 shadow-lg shadow-primary-500/10'
          : 'hover:ring-1 hover:ring-surface-300 dark:hover:ring-surface-600'
      }`}
    >
      {/* Image */}
      <div className="relative h-44 overflow-hidden bg-surface-200 dark:bg-surface-800">
        <img
          src={imageSrc}
          alt={place.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          onError={(e) => {
            const target = e.currentTarget as HTMLImageElement;
            if (target.src !== fallbackImage) {
              target.src = fallbackImage;
            }
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

        {/* Type Badge */}
        <div className="absolute top-3 left-3">
          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold backdrop-blur-sm ${typeInfo.color}`}>
            {typeInfo.icon} {typeInfo.label}
          </span>
        </div>

        {/* Open/Closed Badge */}
        {place.openNow !== undefined && (
          <div className="absolute top-3 right-3">
            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold backdrop-blur-sm ${
              place.openNow
                ? 'bg-emerald-100/90 text-emerald-700 dark:bg-emerald-900/80 dark:text-emerald-400'
                : 'bg-rose-100/90 text-rose-700 dark:bg-rose-900/80 dark:text-rose-400'
            }`}>
              <Clock className="w-3 h-3" />
              {place.openNow ? 'Open' : 'Closed'}
            </span>
          </div>
        )}

        {/* Name overlay */}
        <div className="absolute bottom-3 left-3 right-3">
          <h3 className="text-white font-bold text-base leading-tight truncate">{place.name}</h3>
        </div>
      </div>

      {/* Details */}
      <div className="p-3.5">
        {/* Address */}
        <p className="text-xs text-surface-500 flex items-start gap-1 mb-2.5 line-clamp-2">
          <MapPin className="w-3 h-3 mt-0.5 shrink-0" />
          {place.address}
        </p>

        {/* Rating & Price Row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {place.rating > 0 && (
              <>
                <div className="flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/30">
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  <span className="text-xs font-bold text-amber-700 dark:text-amber-400">{place.rating}</span>
                </div>
                <span className="text-[10px] text-surface-400">
                  ({place.totalRatings.toLocaleString()})
                </span>
              </>
            )}
          </div>

          {priceLabel && (
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
              <DollarSign className="w-3 h-3" />
              {priceLabel}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
