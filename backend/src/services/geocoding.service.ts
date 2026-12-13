import { env } from '../config/env';

interface GeocodingResult {
  lat: number;
  lng: number;
  formattedAddress: string;
}

/**
 * Google Geocoding API wrapper with curated fallback coordinates.
 */
export class GeocodingService {
  private static readonly BASE_URL = 'https://maps.googleapis.com/maps/api/geocode';

  /**
   * Geocode an address string to lat/lng coordinates.
   */
  static async geocode(address: string): Promise<GeocodingResult | null> {
    // Try curated lookup first (instant, no API call)
    const curated = this.getCuratedCoordinates(address);
    if (curated) return curated;

    // Fall back to Google Geocoding API
    if (!env.GOOGLE_PLACES_API_KEY) {
      console.warn('⚠️  Google API key not configured — using default coordinates');
      return {
        lat: 28.6139,
        lng: 77.2090,
        formattedAddress: address,
      };
    }

    try {
      const params = new URLSearchParams({
        address,
        key: env.GOOGLE_PLACES_API_KEY,
      });

      const response = await fetch(`${this.BASE_URL}/json?${params}`);
      const data = (await response.json()) as any;

      if (data.status === 'OK' && data.results?.length) {
        const result = data.results[0];
        return {
          lat: result.geometry.location.lat,
          lng: result.geometry.location.lng,
          formattedAddress: result.formatted_address,
        };
      }
    } catch (error: any) {
      console.warn('Google Geocoding error:', error.message);
    }

    // Live real fallback geocoding (OpenStreetMap Nominatim)
    try {
      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1`,
        { headers: { 'User-Agent': 'VoyageAI-Travel-App/1.0' } }
      );
      const nomData = (await nomRes.json()) as any;
      if (Array.isArray(nomData) && nomData.length > 0) {
        return {
          lat: parseFloat(nomData[0].lat),
          lng: parseFloat(nomData[0].lon),
          formattedAddress: nomData[0].display_name,
        };
      }
    } catch (nomErr: any) {
      console.warn('Live geocoding fallback error:', nomErr.message);
    }

    return null;
  }

  /**
   * Curated coordinates for popular travel destinations.
   * Provides instant results without an API call.
   */
  private static getCuratedCoordinates(address: string): GeocodingResult | null {
    const normalized = address.toLowerCase().trim();

    const COORDINATES: Record<string, { lat: number; lng: number; formatted: string }> = {
      // India
      'delhi': { lat: 28.6139, lng: 77.2090, formatted: 'New Delhi, India' },
      'new delhi': { lat: 28.6139, lng: 77.2090, formatted: 'New Delhi, India' },
      'mumbai': { lat: 19.0760, lng: 72.8777, formatted: 'Mumbai, Maharashtra, India' },
      'bangalore': { lat: 12.9716, lng: 77.5946, formatted: 'Bengaluru, Karnataka, India' },
      'bengaluru': { lat: 12.9716, lng: 77.5946, formatted: 'Bengaluru, Karnataka, India' },
      'jaipur': { lat: 26.9124, lng: 75.7873, formatted: 'Jaipur, Rajasthan, India' },
      'goa': { lat: 15.2993, lng: 74.1240, formatted: 'Goa, India' },
      'kerala': { lat: 10.8505, lng: 76.2711, formatted: 'Kerala, India' },
      'manali': { lat: 32.2396, lng: 77.1887, formatted: 'Manali, Himachal Pradesh, India' },
      'shimla': { lat: 31.1048, lng: 77.1734, formatted: 'Shimla, Himachal Pradesh, India' },
      'udaipur': { lat: 24.5854, lng: 73.7125, formatted: 'Udaipur, Rajasthan, India' },
      'varanasi': { lat: 25.3176, lng: 82.9739, formatted: 'Varanasi, Uttar Pradesh, India' },
      'agra': { lat: 27.1767, lng: 78.0081, formatted: 'Agra, Uttar Pradesh, India' },
      'chennai': { lat: 13.0827, lng: 80.2707, formatted: 'Chennai, Tamil Nadu, India' },
      'kolkata': { lat: 22.5726, lng: 88.3639, formatted: 'Kolkata, West Bengal, India' },
      'hyderabad': { lat: 17.3850, lng: 78.4867, formatted: 'Hyderabad, Telangana, India' },
      'pune': { lat: 18.5204, lng: 73.8567, formatted: 'Pune, Maharashtra, India' },
      'rishikesh': { lat: 30.0869, lng: 78.2676, formatted: 'Rishikesh, Uttarakhand, India' },
      'leh': { lat: 34.1526, lng: 77.5771, formatted: 'Leh, Ladakh, India' },
      'ladakh': { lat: 34.1526, lng: 77.5771, formatted: 'Leh, Ladakh, India' },
      'darjeeling': { lat: 27.0360, lng: 88.2627, formatted: 'Darjeeling, West Bengal, India' },
      'ooty': { lat: 11.4102, lng: 76.6950, formatted: 'Ooty, Tamil Nadu, India' },

      // International
      'paris': { lat: 48.8566, lng: 2.3522, formatted: 'Paris, France' },
      'london': { lat: 51.5074, lng: -0.1278, formatted: 'London, United Kingdom' },
      'tokyo': { lat: 35.6762, lng: 139.6503, formatted: 'Tokyo, Japan' },
      'new york': { lat: 40.7128, lng: -74.0060, formatted: 'New York, USA' },
      'dubai': { lat: 25.2048, lng: 55.2708, formatted: 'Dubai, UAE' },
      'singapore': { lat: 1.3521, lng: 103.8198, formatted: 'Singapore' },
      'bangkok': { lat: 13.7563, lng: 100.5018, formatted: 'Bangkok, Thailand' },
      'bali': { lat: -8.3405, lng: 115.0920, formatted: 'Bali, Indonesia' },
      'rome': { lat: 41.9028, lng: 12.4964, formatted: 'Rome, Italy' },
      'barcelona': { lat: 41.3874, lng: 2.1686, formatted: 'Barcelona, Spain' },
      'amsterdam': { lat: 52.3676, lng: 4.9041, formatted: 'Amsterdam, Netherlands' },
      'sydney': { lat: -33.8688, lng: 151.2093, formatted: 'Sydney, Australia' },
      'maldives': { lat: 3.2028, lng: 73.2207, formatted: 'Maldives' },
      'switzerland': { lat: 46.8182, lng: 8.2275, formatted: 'Switzerland' },
      'zurich': { lat: 47.3769, lng: 8.5417, formatted: 'Zurich, Switzerland' },
      'istanbul': { lat: 41.0082, lng: 28.9784, formatted: 'Istanbul, Turkey' },
      'cairo': { lat: 30.0444, lng: 31.2357, formatted: 'Cairo, Egypt' },
      'seoul': { lat: 37.5665, lng: 126.9780, formatted: 'Seoul, South Korea' },
      'hong kong': { lat: 22.3193, lng: 114.1694, formatted: 'Hong Kong' },
      'kuala lumpur': { lat: 3.1390, lng: 101.6869, formatted: 'Kuala Lumpur, Malaysia' },
      'phuket': { lat: 7.8804, lng: 98.3923, formatted: 'Phuket, Thailand' },
      'vienna': { lat: 48.2082, lng: 16.3738, formatted: 'Vienna, Austria' },
      'prague': { lat: 50.0755, lng: 14.4378, formatted: 'Prague, Czech Republic' },
      'lisbon': { lat: 38.7223, lng: -9.1393, formatted: 'Lisbon, Portugal' },
      'santorini': { lat: 36.3932, lng: 25.4615, formatted: 'Santorini, Greece' },
      'athens': { lat: 37.9838, lng: 23.7275, formatted: 'Athens, Greece' },
      'cape town': { lat: -33.9249, lng: 18.4241, formatted: 'Cape Town, South Africa' },
      'rio de janeiro': { lat: -22.9068, lng: -43.1729, formatted: 'Rio de Janeiro, Brazil' },
      'cancun': { lat: 21.1619, lng: -86.8515, formatted: 'Cancún, Mexico' },
    };

    // Exact match
    if (COORDINATES[normalized]) {
      const c = COORDINATES[normalized];
      return { lat: c.lat, lng: c.lng, formattedAddress: c.formatted };
    }

    // Partial match
    for (const [key, value] of Object.entries(COORDINATES)) {
      if (normalized.includes(key) || key.includes(normalized)) {
        return { lat: value.lat, lng: value.lng, formattedAddress: value.formatted };
      }
    }

    return null;
  }
}
