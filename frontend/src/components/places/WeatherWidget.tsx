'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Thermometer, Droplets, Wind, Eye, Sun, Cloud, CloudRain, CloudSnow, CloudLightning, CloudFog, ChevronDown, ChevronUp } from 'lucide-react';
import api from '@/lib/api';
import { getWeatherIcon } from '@/lib/utils';

interface CurrentWeather {
  city: string;
  country: string;
  temperature: number;
  feelsLike: number;
  humidity: number;
  pressure: number;
  windSpeed: number;
  visibility: number;
  description: string;
  icon: string;
  main: string;
  sunrise: string;
  sunset: string;
}

interface ForecastDay {
  date: string;
  tempMin: number;
  tempMax: number;
  avgTemp: number;
  description: string;
  icon: string;
  main: string;
  precipitation: number;
}

interface WeatherWidgetProps {
  city: string;
  compact?: boolean;
  className?: string;
}

const WEATHER_GRADIENTS: Record<string, string> = {
  Clear: 'from-amber-400 via-orange-400 to-yellow-500',
  Clouds: 'from-slate-400 via-gray-400 to-slate-500',
  Rain: 'from-blue-500 via-indigo-500 to-blue-600',
  Drizzle: 'from-blue-400 via-cyan-400 to-blue-500',
  Thunderstorm: 'from-purple-600 via-indigo-600 to-slate-700',
  Snow: 'from-blue-100 via-white to-blue-200',
  Mist: 'from-gray-300 via-slate-300 to-gray-400',
  Fog: 'from-gray-300 via-slate-300 to-gray-400',
  Haze: 'from-yellow-200 via-amber-200 to-orange-300',
};

function WeatherIcon({ main, size = 'md' }: { main: string; size?: 'sm' | 'md' | 'lg' }) {
  const sizeClass = size === 'lg' ? 'w-12 h-12' : size === 'md' ? 'w-8 h-8' : 'w-5 h-5';
  const iconProps = { className: `${sizeClass} drop-shadow-lg` };

  switch (main) {
    case 'Clear': return <Sun {...iconProps} style={{ color: '#fbbf24' }} />;
    case 'Clouds': return <Cloud {...iconProps} style={{ color: '#94a3b8' }} />;
    case 'Rain':
    case 'Drizzle': return <CloudRain {...iconProps} style={{ color: '#60a5fa' }} />;
    case 'Snow': return <CloudSnow {...iconProps} style={{ color: '#bfdbfe' }} />;
    case 'Thunderstorm': return <CloudLightning {...iconProps} style={{ color: '#818cf8' }} />;
    case 'Mist':
    case 'Fog':
    case 'Haze': return <CloudFog {...iconProps} style={{ color: '#cbd5e1' }} />;
    default: return <Sun {...iconProps} style={{ color: '#fbbf24' }} />;
  }
}

export function WeatherWidget({ city, compact = false, className = '' }: WeatherWidgetProps) {
  const [weather, setWeather] = useState<CurrentWeather | null>(null);
  const [forecast, setForecast] = useState<ForecastDay[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!city) return;

    setLoading(true);
    Promise.all([
      api.get<any>(`/weather/current/${encodeURIComponent(city)}`).then((res) => res.data),
      api.get<any>(`/weather/forecast/${encodeURIComponent(city)}`).then((res) => res.data),
    ])
      .then(([currentData, forecastData]) => {
        setWeather(currentData);
        setForecast(forecastData || []);
      })
      .catch(() => {
        setWeather(null);
        setForecast([]);
      })
      .finally(() => setLoading(false));
  }, [city]);

  if (loading) {
    return (
      <div className={`glass-card p-4 ${className}`}>
        <div className="flex items-center gap-3 animate-pulse">
          <div className="w-10 h-10 rounded-xl skeleton" />
          <div className="flex-1 space-y-2">
            <div className="h-4 skeleton w-20" />
            <div className="h-3 skeleton w-32" />
          </div>
        </div>
      </div>
    );
  }

  if (!weather) return null;

  const gradient = WEATHER_GRADIENTS[weather.main] || WEATHER_GRADIENTS.Clear;

  // ── Compact Mode ─────────────────────────────────
  if (compact) {
    return (
      <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl glass text-sm ${className}`}>
        <WeatherIcon main={weather.main} size="sm" />
        <span className="font-bold">{weather.temperature}°C</span>
        <span className="text-surface-500 text-xs capitalize">{weather.description}</span>
      </div>
    );
  }

  // ── Full Mode ────────────────────────────────────
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`glass-card overflow-hidden ${className}`}
    >
      {/* Header with gradient */}
      <div className={`relative bg-gradient-to-r ${gradient} p-4 text-white`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium opacity-90">{weather.city}, {weather.country}</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-4xl font-bold tracking-tight">{weather.temperature}°</span>
              <span className="text-lg opacity-80">C</span>
            </div>
            <p className="text-sm opacity-80 capitalize mt-0.5">{weather.description}</p>
          </div>
          <WeatherIcon main={weather.main} size="lg" />
        </div>
        <p className="text-xs opacity-70 mt-2">Feels like {weather.feelsLike}°C</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-px bg-surface-200 dark:bg-surface-700">
        <div className="bg-surface-50 dark:bg-surface-900 p-3 text-center">
          <Droplets className="w-4 h-4 text-blue-500 mx-auto mb-1" />
          <p className="text-xs font-bold">{weather.humidity}%</p>
          <p className="text-[10px] text-surface-400">Humidity</p>
        </div>
        <div className="bg-surface-50 dark:bg-surface-900 p-3 text-center">
          <Wind className="w-4 h-4 text-teal-500 mx-auto mb-1" />
          <p className="text-xs font-bold">{weather.windSpeed} m/s</p>
          <p className="text-[10px] text-surface-400">Wind</p>
        </div>
        <div className="bg-surface-50 dark:bg-surface-900 p-3 text-center">
          <Eye className="w-4 h-4 text-indigo-500 mx-auto mb-1" />
          <p className="text-xs font-bold">{(weather.visibility / 1000).toFixed(1)} km</p>
          <p className="text-[10px] text-surface-400">Visibility</p>
        </div>
      </div>

      {/* Expandable Forecast */}
      {forecast.length > 0 && (
        <>
          <button
            onClick={() => setExpanded(!expanded)}
            className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-medium text-surface-500 hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors"
          >
            <span>5-Day Forecast</span>
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <div className="px-4 pb-3 space-y-2">
                  {forecast.map((day) => (
                    <div
                      key={day.date}
                      className="flex items-center justify-between py-2 border-b border-surface-100 dark:border-surface-800 last:border-0"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <WeatherIcon main={day.main} size="sm" />
                        <div>
                          <p className="text-xs font-medium">
                            {new Date(day.date).toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' })}
                          </p>
                          <p className="text-[10px] text-surface-400 capitalize">{day.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-xs">
                        {day.precipitation > 20 && (
                          <span className="text-blue-500 font-medium">{Math.round(day.precipitation)}%</span>
                        )}
                        <span className="font-bold">{day.tempMax}°</span>
                        <span className="text-surface-400">{day.tempMin}°</span>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </motion.div>
  );
}
