import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';

interface FlightSearchParams {
  origin: string;
  destination: string;
  departDate: string;
  returnDate?: string;
  adults: number;
  children?: number;
  travelClass: string;
}

interface FlightOffer {
  id: string;
  airline: string;
  airlineCode: string;
  price: number;
  currency: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  stops: number;
  returnDepartureTime?: string;
  returnArrivalTime?: string;
  returnDuration?: string;
  returnStops?: number;
  cabin: string;
  seatsAvailable: number;
}

/**
 * Amadeus Self-Service API integration for flight search.
 */
export class AmadeusService {
  private static accessToken: string | null = null;
  private static tokenExpiry: number = 0;

  /**
   * Get OAuth access token from Amadeus.
   */
  private static async getAccessToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    const baseUrl = env.AMADEUS_HOSTNAME === 'production'
      ? 'https://api.amadeus.com'
      : 'https://test.api.amadeus.com';

    const response = await fetch(`${baseUrl}/v1/security/oauth2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: env.AMADEUS_CLIENT_ID,
        client_secret: env.AMADEUS_CLIENT_SECRET,
      }),
    });

    if (!response.ok) {
      throw new AppError('Failed to authenticate with Amadeus API', 503);
    }

    const data = await response.json();
    this.accessToken = data.access_token;
    this.tokenExpiry = Date.now() + (data.expires_in - 60) * 1000;

    return this.accessToken!;
  }

  /**
   * Search for flight offers.
   */
  static async searchFlights(params: FlightSearchParams): Promise<FlightOffer[]> {
    if (!env.AMADEUS_CLIENT_ID || !env.AMADEUS_CLIENT_SECRET) {
      console.warn('⚠️  Amadeus API not configured — returning mock flights');
      return this.getMockFlights(params);
    }

    try {
      const token = await this.getAccessToken();
      const baseUrl = env.AMADEUS_HOSTNAME === 'production'
        ? 'https://api.amadeus.com'
        : 'https://test.api.amadeus.com';

      const searchParams = new URLSearchParams({
        originLocationCode: params.origin,
        destinationLocationCode: params.destination,
        departureDate: params.departDate,
        adults: params.adults.toString(),
        travelClass: params.travelClass,
        max: '20',
        currencyCode: 'INR',
      });

      if (params.returnDate) {
        searchParams.append('returnDate', params.returnDate);
      }
      if (params.children) {
        searchParams.append('children', params.children.toString());
      }

      const response = await fetch(
        `${baseUrl}/v2/shopping/flight-offers?${searchParams}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        console.error('Amadeus API error:', error);
        throw new AppError('Flight search failed', 503);
      }

      const data = await response.json();
      return this.transformFlightOffers(data.data || []);
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      console.error('Amadeus search error:', error.message);
      return this.getMockFlights(params);
    }
  }

  private static transformFlightOffers(offers: any[]): FlightOffer[] {
    return offers.map((offer: any) => {
      const outbound = offer.itineraries?.[0];
      const inbound = offer.itineraries?.[1];
      const firstSegment = outbound?.segments?.[0];
      const lastSegment = outbound?.segments?.[outbound.segments.length - 1];

      return {
        id: offer.id,
        airline: firstSegment?.carrierCode || 'Unknown',
        airlineCode: firstSegment?.carrierCode || '',
        price: parseFloat(offer.price?.total || '0'),
        currency: offer.price?.currency || 'INR',
        departureTime: firstSegment?.departure?.at || '',
        arrivalTime: lastSegment?.arrival?.at || '',
        duration: outbound?.duration || '',
        stops: (outbound?.segments?.length || 1) - 1,
        returnDepartureTime: inbound?.segments?.[0]?.departure?.at,
        returnArrivalTime: inbound?.segments?.[inbound?.segments?.length - 1]?.arrival?.at,
        returnDuration: inbound?.duration,
        returnStops: inbound ? (inbound.segments.length - 1) : undefined,
        cabin: offer.travelerPricings?.[0]?.fareDetailsBySegment?.[0]?.cabin || 'ECONOMY',
        seatsAvailable: offer.numberOfBookableSeats || 0,
      };
    });
  }

  private static getMockFlights(params: FlightSearchParams): FlightOffer[] {
    const airlines = [
      { code: 'AI', name: 'Air India' },
      { code: '6E', name: 'IndiGo' },
      { code: 'SG', name: 'SpiceJet' },
      { code: 'UK', name: 'Vistara' },
      { code: 'G8', name: 'Go First' },
    ];

    return airlines.map((airline, i) => ({
      id: `mock-${i + 1}`,
      airline: airline.name,
      airlineCode: airline.code,
      price: 3500 + Math.floor(Math.random() * 8000),
      currency: 'INR',
      departureTime: `${params.departDate}T${6 + i * 3}:00:00`,
      arrivalTime: `${params.departDate}T${8 + i * 3}:30:00`,
      duration: 'PT2H30M',
      stops: i % 3 === 0 ? 0 : 1,
      returnDepartureTime: params.returnDate ? `${params.returnDate}T${7 + i * 2}:00:00` : undefined,
      returnArrivalTime: params.returnDate ? `${params.returnDate}T${9 + i * 2}:30:00` : undefined,
      returnDuration: params.returnDate ? 'PT2H30M' : undefined,
      returnStops: params.returnDate ? (i % 2 === 0 ? 0 : 1) : undefined,
      cabin: params.travelClass,
      seatsAvailable: 5 + Math.floor(Math.random() * 20),
    }));
  }
}
