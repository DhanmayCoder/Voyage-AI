import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';

interface PlaceResult {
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
}

interface PlaceDetails extends PlaceResult {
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
}

/**
 * Google Places API wrapper for hotel, restaurant, and attraction discovery.
 */
export class PlacesService {
  private static readonly BASE_URL = 'https://maps.googleapis.com/maps/api/place';

  /**
   * Search for nearby places by type.
   */
  static async searchNearby(
    lat: number,
    lng: number,
    type: string,
    radius = 5000
  ): Promise<PlaceResult[]> {
    if (!env.GOOGLE_PLACES_API_KEY) {
      console.warn('⚠️  Google Places API key not configured — returning mock places');
      return this.getMockPlaces(type);
    }

    try {
      const params = new URLSearchParams({
        location: `${lat},${lng}`,
        radius: radius.toString(),
        type,
        key: env.GOOGLE_PLACES_API_KEY,
      });

      const response = await fetch(`${this.BASE_URL}/nearbysearch/json?${params}`);
      const data = (await response.json()) as any;

      if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
        throw new AppError(`Places API error: ${data.status}`, 503);
      }

      return (data.results || []).map(this.transformPlace);
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      console.error('Places search error:', error.message);
      return this.getMockPlaces(type);
    }
  }

  /**
   * Text-based search for places.
   */
  static async textSearch(query: string, type?: string): Promise<PlaceResult[]> {
    if (!env.GOOGLE_PLACES_API_KEY) {
      return this.getMockPlaces(type || 'tourist_attraction');
    }

    try {
      const params = new URLSearchParams({
        query,
        key: env.GOOGLE_PLACES_API_KEY,
      });
      if (type) params.append('type', type);

      const response = await fetch(`${this.BASE_URL}/textsearch/json?${params}`);
      const data = (await response.json()) as any;

      return (data.results || []).map(this.transformPlace);
    } catch (error: any) {
      console.error('Places text search error:', error.message);
      return this.getMockPlaces(type || 'tourist_attraction');
    }
  }

  /**
   * Get detailed information about a specific place.
   */
  static async getPlaceDetails(placeId: string): Promise<PlaceDetails | null> {
    if (!env.GOOGLE_PLACES_API_KEY) {
      return null;
    }

    try {
      const params = new URLSearchParams({
        place_id: placeId,
        fields: 'name,formatted_address,formatted_phone_number,website,rating,user_ratings_total,types,photos,opening_hours,reviews,geometry,price_level',
        key: env.GOOGLE_PLACES_API_KEY,
      });

      const response = await fetch(`${this.BASE_URL}/details/json?${params}`);
      const data = (await response.json()) as any;

      if (data.status !== 'OK') {
        return null;
      }

      const place = data.result;
      return {
        placeId,
        name: place.name,
        address: place.formatted_address,
        rating: place.rating || 0,
        totalRatings: place.user_ratings_total || 0,
        types: place.types || [],
        photo: place.photos?.[0]
          ? this.getPhotoUrl(place.photos[0].photo_reference)
          : null,
        coordinates: {
          lat: place.geometry.location.lat,
          lng: place.geometry.location.lng,
        },
        priceLevel: place.price_level,
        phone: place.formatted_phone_number,
        website: place.website,
        reviews: (place.reviews || []).map((r: any) => ({
          author: r.author_name,
          rating: r.rating,
          text: r.text,
          time: new Date(r.time * 1000).toISOString(),
        })),
        openingHours: place.opening_hours?.weekday_text || [],
        photos: (place.photos || []).slice(0, 10).map((p: any) =>
          this.getPhotoUrl(p.photo_reference)
        ),
      };
    } catch (error: any) {
      console.error('Place details error:', error.message);
      return null;
    }
  }

  /**
   * Get photo URL from photo reference.
   */
  static getPhotoUrl(photoReference: string, maxWidth = 800): string {
    return `${this.BASE_URL}/photo?maxwidth=${maxWidth}&photo_reference=${photoReference}&key=${env.GOOGLE_PLACES_API_KEY}`;
  }

  private static transformPlace(place: any): PlaceResult {
    return {
      placeId: place.place_id,
      name: place.name,
      address: place.formatted_address || place.vicinity || '',
      rating: place.rating || 0,
      totalRatings: place.user_ratings_total || 0,
      types: place.types || [],
      photo: place.photos?.[0]
        ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photo_reference=${place.photos[0].photo_reference}&key=${env.GOOGLE_PLACES_API_KEY}`
        : null,
      coordinates: {
        lat: place.geometry?.location?.lat || 0,
        lng: place.geometry?.location?.lng || 0,
      },
      openNow: place.opening_hours?.open_now,
      priceLevel: place.price_level,
    };
  }

  private static getMockPlaces(type: string): PlaceResult[] {
    const mockData: Record<string, PlaceResult[]> = {
      hotel: [
        { placeId: 'mock-h1', name: 'The Grand Palace Hotel', address: 'Main Street, City Center', rating: 4.5, totalRatings: 1234, types: ['hotel'], photo: null, coordinates: { lat: 28.6139, lng: 77.2090 }, priceLevel: 3 },
        { placeId: 'mock-h2', name: 'Sunset Beach Resort', address: 'Beach Road, Coastal Area', rating: 4.3, totalRatings: 856, types: ['hotel'], photo: null, coordinates: { lat: 28.6200, lng: 77.2100 }, priceLevel: 4 },
        { placeId: 'mock-h3', name: 'Mountain View Lodge', address: 'Hill Station Road', rating: 4.7, totalRatings: 432, types: ['hotel'], photo: null, coordinates: { lat: 28.6300, lng: 77.2200 }, priceLevel: 2 },
      ],
      restaurant: [
        { placeId: 'mock-r1', name: 'Spice Garden Restaurant', address: 'Food Street, Market Area', rating: 4.4, totalRatings: 2100, types: ['restaurant'], photo: null, coordinates: { lat: 28.6139, lng: 77.2090 }, priceLevel: 2 },
        { placeId: 'mock-r2', name: 'The Royal Kitchen', address: 'Heritage Road', rating: 4.6, totalRatings: 1540, types: ['restaurant'], photo: null, coordinates: { lat: 28.6200, lng: 77.2100 }, priceLevel: 3 },
        { placeId: 'mock-r3', name: 'Café De Paris', address: 'Connaught Place', rating: 4.2, totalRatings: 980, types: ['restaurant', 'cafe'], photo: null, coordinates: { lat: 28.6300, lng: 77.2200 }, priceLevel: 2 },
      ],
      tourist_attraction: [
        { placeId: 'mock-a1', name: 'Historic Fort & Museum', address: 'Old City', rating: 4.5, totalRatings: 5600, types: ['tourist_attraction'], photo: null, coordinates: { lat: 28.6139, lng: 77.2090 } },
        { placeId: 'mock-a2', name: 'Botanical Gardens', address: 'Garden Road', rating: 4.3, totalRatings: 3200, types: ['tourist_attraction', 'park'], photo: null, coordinates: { lat: 28.6200, lng: 77.2100 } },
        { placeId: 'mock-a3', name: 'Sacred Temple Complex', address: 'Temple Road', rating: 4.8, totalRatings: 7800, types: ['tourist_attraction', 'place_of_worship'], photo: null, coordinates: { lat: 28.6300, lng: 77.2200 } },
      ],
    };

    return mockData[type] || mockData['tourist_attraction'];
  }
}
