import { env } from '../config/env';

interface CurrentWeather {
  city: string;
  country: string;
  temperature: number;
  feelsLike: number;
  humidity: number;
  pressure: number;
  windSpeed: number;
  windDirection: number;
  visibility: number;
  clouds: number;
  description: string;
  icon: string;
  main: string;
  sunrise: string;
  sunset: string;
  uvIndex?: number;
}

interface ForecastDay {
  date: string;
  tempMin: number;
  tempMax: number;
  avgTemp: number;
  humidity: number;
  windSpeed: number;
  description: string;
  icon: string;
  main: string;
  precipitation: number;
}

/**
 * OpenWeather API integration for current conditions and forecasts.
 */
export class WeatherService {
  private static readonly BASE_URL = 'https://api.openweathermap.org/data/2.5';

  /**
   * Get current weather for a city.
   */
  static async getCurrentWeather(city: string): Promise<CurrentWeather> {
    if (!env.OPENWEATHER_API_KEY) {
      console.warn('⚠️  OpenWeather API key not configured — returning mock data');
      return this.getMockCurrentWeather(city);
    }

    try {
      const params = new URLSearchParams({
        q: city,
        appid: env.OPENWEATHER_API_KEY,
        units: 'metric',
      });

      const response = await fetch(`${this.BASE_URL}/weather?${params}`);
      
      if (!response.ok) {
        if (response.status === 404) {
          return this.getMockCurrentWeather(city);
        }
        throw new Error(`Weather API error: ${response.status}`);
      }

      const data = (await response.json()) as any;

      return {
        city: data.name,
        country: data.sys?.country || '',
        temperature: Math.round(data.main.temp),
        feelsLike: Math.round(data.main.feels_like),
        humidity: data.main.humidity,
        pressure: data.main.pressure,
        windSpeed: data.wind.speed,
        windDirection: data.wind.deg || 0,
        visibility: data.visibility || 10000,
        clouds: data.clouds?.all || 0,
        description: data.weather[0]?.description || 'Clear',
        icon: data.weather[0]?.icon || '01d',
        main: data.weather[0]?.main || 'Clear',
        sunrise: new Date(data.sys.sunrise * 1000).toISOString(),
        sunset: new Date(data.sys.sunset * 1000).toISOString(),
      };
    } catch (error: any) {
      console.error('Weather API error:', error.message);
      return this.getMockCurrentWeather(city);
    }
  }

  /**
   * Get 5-day weather forecast for a city.
   */
  static async getForecast(city: string): Promise<ForecastDay[]> {
    if (!env.OPENWEATHER_API_KEY) {
      return this.getMockForecast(city);
    }

    try {
      const params = new URLSearchParams({
        q: city,
        appid: env.OPENWEATHER_API_KEY,
        units: 'metric',
      });

      const response = await fetch(`${this.BASE_URL}/forecast?${params}`);
      
      if (!response.ok) {
        return this.getMockForecast(city);
      }

      const data = (await response.json()) as any;

      // Group by day and aggregate
      const dailyMap = new Map<string, any[]>();
      for (const item of data.list) {
        const date = item.dt_txt.split(' ')[0];
        if (!dailyMap.has(date)) {
          dailyMap.set(date, []);
        }
        dailyMap.get(date)!.push(item);
      }

      const forecast: ForecastDay[] = [];
      dailyMap.forEach((items, date) => {
        const temps = items.map((i: any) => i.main.temp);
        const mainItem = items[Math.floor(items.length / 2)]; // midday reading

        forecast.push({
          date,
          tempMin: Math.round(Math.min(...temps)),
          tempMax: Math.round(Math.max(...temps)),
          avgTemp: Math.round(temps.reduce((a: number, b: number) => a + b, 0) / temps.length),
          humidity: mainItem.main.humidity,
          windSpeed: mainItem.wind.speed,
          description: mainItem.weather[0]?.description || 'Clear',
          icon: mainItem.weather[0]?.icon || '01d',
          main: mainItem.weather[0]?.main || 'Clear',
          precipitation: items.reduce((sum: number, i: any) => sum + (i.pop || 0), 0) / items.length * 100,
        });
      });

      return forecast.slice(0, 5);
    } catch (error: any) {
      console.error('Forecast API error:', error.message);
      return this.getMockForecast(city);
    }
  }

  private static getMockCurrentWeather(city: string): CurrentWeather {
    return {
      city,
      country: 'IN',
      temperature: 28,
      feelsLike: 32,
      humidity: 65,
      pressure: 1013,
      windSpeed: 3.5,
      windDirection: 180,
      visibility: 10000,
      clouds: 25,
      description: 'Partly cloudy',
      icon: '02d',
      main: 'Clouds',
      sunrise: new Date().toISOString(),
      sunset: new Date().toISOString(),
    };
  }

  private static getMockForecast(_city: string): ForecastDay[] {
    const conditions = ['Clear', 'Clouds', 'Rain', 'Clear', 'Clouds'];
    return conditions.map((main, i) => {
      const date = new Date();
      date.setDate(date.getDate() + i + 1);
      return {
        date: date.toISOString().split('T')[0],
        tempMin: 22 + Math.floor(Math.random() * 5),
        tempMax: 30 + Math.floor(Math.random() * 5),
        avgTemp: 26 + Math.floor(Math.random() * 4),
        humidity: 50 + Math.floor(Math.random() * 30),
        windSpeed: 2 + Math.random() * 5,
        description: main.toLowerCase(),
        icon: main === 'Clear' ? '01d' : main === 'Clouds' ? '03d' : '10d',
        main,
        precipitation: main === 'Rain' ? 60 : 10,
      };
    });
  }
}
