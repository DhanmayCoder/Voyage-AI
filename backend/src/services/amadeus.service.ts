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

const SKY_SCRAPPER_HOST = 'sky-scrapper.p.rapidapi.com';
const SKY_SCRAPPER_BASE = `https://${SKY_SCRAPPER_HOST}`;

/** Map VoyageAI cabin class names → Sky Scrapper cabinClass values */
const CABIN_MAP: Record<string, string> = {
  ECONOMY: 'economy',
  PREMIUM_ECONOMY: 'premiumEconomy',
  BUSINESS: 'business',
  FIRST: 'first',
};

/** Simple in-memory cache so we don't re-resolve the same IATA codes repeatedly */
const airportCache = new Map<string, { skyId: string; entityId: string }>();

/**
 * Sky Scrapper API integration for flight search (via RapidAPI).
 * Replaces the Duffel API integration.
 *
 * Sign up free at https://rapidapi.com/DataCrawler/api/sky-scrapper
 * and set RAPIDAPI_KEY in your .env file.
 *
 * Docs: https://rapidapi.com/DataCrawler/api/sky-scrapper
 */
export class AmadeusService {
  // ─────────────────────────────────────────────────────────
  // Public API — same signature as before, nothing else changes
  // ─────────────────────────────────────────────────────────

  static async searchFlights(params: FlightSearchParams): Promise<FlightOffer[]> {
    if (!env.RAPIDAPI_KEY) {
      console.warn('⚠️  RapidAPI key not configured — returning mock flights');
      return this.getMockFlights(params);
    }

    try {
      // Step 1: Resolve IATA codes → Sky Scrapper SkyId/EntityId
      const [originInfo, destInfo] = await Promise.all([
        this.resolveAirport(params.origin),
        this.resolveAirport(params.destination),
      ]);

      if (!originInfo || !destInfo) {
        console.warn('⚠️  Could not resolve airport IDs — returning mock flights');
        return this.getMockFlights(params);
      }

      // Step 2: Fetch flight offers
      const offers = await this.fetchFlights(params, originInfo, destInfo);
      return this.transformOffers(offers, params);
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      console.error('Sky Scrapper search error:', error.message);
      return this.getMockFlights(params);
    }
  }

  // ─────────────────────────────────────────────────────────
  // Step 1 — Airport resolution
  // ─────────────────────────────────────────────────────────

  /**
   * GET /api/v1/flights/searchAirport
   * Resolves an IATA code (e.g. "DEL") to the skyId + entityId
   * that Sky Scrapper's flight search endpoint requires.
   */
  private static async resolveAirport(
    iata: string
  ): Promise<{ skyId: string; entityId: string } | null> {
    const cacheKey = iata.toUpperCase();
    if (airportCache.has(cacheKey)) return airportCache.get(cacheKey)!;

    const url = new URL(`${SKY_SCRAPPER_BASE}/api/v1/flights/searchAirport`);
    url.searchParams.set('query', iata);
    url.searchParams.set('locale', 'en-US');

    const res = await fetch(url.toString(), {
      headers: this.rapidApiHeaders(),
    });

    if (!res.ok) {
      console.error(`Airport resolve failed for "${iata}":`, res.status);
      return null;
    }

    const json = (await res.json()) as any;
    const places: any[] = json?.data ?? [];

    // Prefer an exact IATA match; otherwise take the first result
    const match =
      places.find(
        (p: any) =>
          (p.iata ?? '').toUpperCase() === cacheKey ||
          (p.skyId ?? '').toUpperCase() === cacheKey
      ) ?? places[0];

    if (!match) return null;

    const result = {
      skyId: match.skyId ?? match.iata ?? iata,
      entityId: match.entityId ?? match.id ?? '',
    };

    airportCache.set(cacheKey, result);
    return result;
  }

  // ─────────────────────────────────────────────────────────
  // Step 2 — Flight search
  // ─────────────────────────────────────────────────────────

  /**
   * GET /api/v2/flights/searchFlightsComplete
   * Returns a paginated list of itineraries. We grab the first page only.
   */
  private static async fetchFlights(
    params: FlightSearchParams,
    origin: { skyId: string; entityId: string },
    dest: { skyId: string; entityId: string }
  ): Promise<any[]> {
    const url = new URL(`${SKY_SCRAPPER_BASE}/api/v2/flights/searchFlightsComplete`);
    url.searchParams.set('originSkyId', origin.skyId);
    url.searchParams.set('destinationSkyId', dest.skyId);
    url.searchParams.set('originEntityId', origin.entityId);
    url.searchParams.set('destinationEntityId', dest.entityId);
    url.searchParams.set('date', params.departDate);
    url.searchParams.set('cabinClass', CABIN_MAP[params.travelClass] ?? 'economy');
    url.searchParams.set('adults', String(params.adults ?? 1));
    url.searchParams.set('childrens', String(params.children ?? 0));
    url.searchParams.set('currency', 'INR');
    url.searchParams.set('market', 'IN');
    url.searchParams.set('countryCode', 'IN');
    url.searchParams.set('locale', 'en-IN');

    if (params.returnDate) {
      url.searchParams.set('returnDate', params.returnDate);
    }

    const res = await fetch(url.toString(), {
      headers: this.rapidApiHeaders(),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      console.error('Sky Scrapper flight search error:', body);
      throw new AppError('Flight search failed', 503);
    }

    const json = (await res.json()) as any;
    // Results are under data.itineraries
    return json?.data?.itineraries ?? [];
  }

  // ─────────────────────────────────────────────────────────
  // Transform Sky Scrapper itineraries → FlightOffer shape
  // ─────────────────────────────────────────────────────────

  private static transformOffers(
    itineraries: any[],
    params: FlightSearchParams
  ): FlightOffer[] {
    return itineraries.slice(0, 20).map((item: any, idx: number) => {
      const legs: any[] = item.legs ?? [];
      const outboundLeg = legs[0] ?? {};
      const inboundLeg = legs[1]; // present only for round-trips

      // Price
      const price = item.price?.raw ?? item.price?.formatted ?? 0;
      const priceNum = typeof price === 'number' ? price : parseFloat(String(price).replace(/[^0-9.]/g, ''));

      // Airline — first carrier on outbound leg
      const carriers = outboundLeg.carriers?.marketing ?? [];
      const carrier = carriers[0] ?? {};
      const airlineName = carrier.name ?? 'Unknown';
      const airlineCode = carrier.alternateId ?? carrier.iataCode ?? '';

      // Stops
      const outboundStops = Math.max(0, (outboundLeg.stopCount ?? 0));
      const inboundStops = inboundLeg
        ? Math.max(0, (inboundLeg.stopCount ?? 0))
        : undefined;

      // Duration (Sky Scrapper gives it in minutes as a number)
      const fmtDuration = (mins: number | undefined) => {
        if (!mins) return 'PT0M';
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        return `PT${h}H${m}M`;
      };

      return {
        id: item.id ?? `ss-${idx}`,
        airline: airlineName,
        airlineCode,
        price: isNaN(priceNum) ? 0 : priceNum,
        currency: 'INR',
        departureTime: outboundLeg.departure ?? '',
        arrivalTime: outboundLeg.arrival ?? '',
        duration: fmtDuration(outboundLeg.durationInMinutes),
        stops: outboundStops,

        // Round-trip return leg
        returnDepartureTime: inboundLeg?.departure ?? undefined,
        returnArrivalTime: inboundLeg?.arrival ?? undefined,
        returnDuration: inboundLeg ? fmtDuration(inboundLeg.durationInMinutes) : undefined,
        returnStops: inboundStops,

        cabin: params.travelClass,
        seatsAvailable: 0, // Sky Scrapper doesn't expose seat counts
      };
    });
  }

  // ─────────────────────────────────────────────────────────
  // Shared RapidAPI headers
  // ─────────────────────────────────────────────────────────

  private static rapidApiHeaders(): Record<string, string> {
    return {
      'x-rapidapi-key': env.RAPIDAPI_KEY,
      'x-rapidapi-host': SKY_SCRAPPER_HOST,
    };
  }

  // ─────────────────────────────────────────────────────────
  // Fallback mock data (used when RAPIDAPI_KEY is not set)
  // ─────────────────────────────────────────────────────────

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
      departureTime: `${params.departDate}T${String(6 + i * 3).padStart(2, '0')}:00:00`,
      arrivalTime:   `${params.departDate}T${String(8 + i * 3).padStart(2, '0')}:30:00`,
      duration: 'PT2H30M',
      stops: i % 3 === 0 ? 0 : 1,
      returnDepartureTime: params.returnDate
        ? `${params.returnDate}T${String(7 + i * 2).padStart(2, '0')}:00:00`
        : undefined,
      returnArrivalTime: params.returnDate
        ? `${params.returnDate}T${String(9 + i * 2).padStart(2, '0')}:30:00`
        : undefined,
      returnDuration: params.returnDate ? 'PT2H30M' : undefined,
      returnStops: params.returnDate ? (i % 2 === 0 ? 0 : 1) : undefined,
      cabin: params.travelClass,
      seatsAvailable: 5 + Math.floor(Math.random() * 20),
    }));
  }
}
