/**
 * Weather API utility functions for querying Open-Meteo Historical Weather API
 * These functions can be used by both the agent and the sandbox
 */

export interface WeatherQueryParams {
  latitude: number;
  longitude: number;
  startDate: string; // yyyy-mm-dd
  endDate: string; // yyyy-mm-dd
  hourly?: string[]; // e.g., ['temperature_2m', 'precipitation']
  daily?: string[]; // e.g., ['temperature_2m_max', 'precipitation_sum']
  timezone?: string; // e.g., 'America/New_York' or 'auto'
  temperatureUnit?: 'celsius' | 'fahrenheit';
}

export interface WeatherResponse {
  latitude: number;
  longitude: number;
  elevation: number;
  generationtime_ms: number;
  utc_offset_seconds: number;
  timezone: string;
  timezone_abbreviation: string;
  hourly?: {
    time: string[];
    [key: string]: any;
  };
  hourly_units?: {
    [key: string]: string;
  };
  daily?: {
    time: string[];
    [key: string]: any;
  };
  daily_units?: {
    [key: string]: string;
  };
}

/**
 * Fetch historical weather data from Open-Meteo API
 */
export async function fetchWeatherData(params: WeatherQueryParams): Promise<WeatherResponse> {
  const {
    latitude,
    longitude,
    startDate,
    endDate,
    hourly,
    daily,
    timezone = 'auto',
    temperatureUnit = 'celsius',
  } = params;

  const url = new URL('https://archive-api.open-meteo.com/v1/archive');
  url.searchParams.set('latitude', latitude.toString());
  url.searchParams.set('longitude', longitude.toString());
  url.searchParams.set('start_date', startDate);
  url.searchParams.set('end_date', endDate);
  url.searchParams.set('timezone', timezone);
  url.searchParams.set('temperature_unit', temperatureUnit);

  if (hourly && hourly.length > 0) {
    url.searchParams.set('hourly', hourly.join(','));
  }

  if (daily && daily.length > 0) {
    url.searchParams.set('daily', daily.join(','));
  }

  const response = await fetch(url.toString());

  if (!response.ok) {
    throw new Error(`Weather API error: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Common weather variables that can be queried
 */
export const WEATHER_VARIABLES = {
  hourly: {
    temperature: ['temperature_2m', 'apparent_temperature'],
    precipitation: ['precipitation', 'rain', 'snowfall'],
    wind: ['wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m'],
    humidity: ['relative_humidity_2m', 'dew_point_2m'],
    pressure: ['surface_pressure', 'pressure_msl'],
    cloud: ['cloud_cover', 'cloud_cover_low', 'cloud_cover_mid', 'cloud_cover_high'],
    solar: ['shortwave_radiation', 'direct_radiation', 'diffuse_radiation'],
  },
  daily: {
    temperature: ['temperature_2m_max', 'temperature_2m_min', 'temperature_2m_mean'],
    precipitation: ['precipitation_sum', 'rain_sum', 'snowfall_sum', 'precipitation_hours'],
    wind: ['wind_speed_10m_max', 'wind_gusts_10m_max', 'wind_direction_10m_dominant'],
    sun: ['sunrise', 'sunset', 'sunshine_duration', 'daylight_duration'],
    solar: ['shortwave_radiation_sum'],
  },
};

/**
 * Helper to get weather data for a city (using approximate coordinates)
 */
export const CITIES = {
  'New York': { latitude: 40.7128, longitude: -74.0060 },
  'London': { latitude: 51.5074, longitude: -0.1278 },
  'Tokyo': { latitude: 35.6762, longitude: 139.6503 },
  'Paris': { latitude: 48.8566, longitude: 2.3522 },
  'Berlin': { latitude: 52.5200, longitude: 13.4050 },
  'Sydney': { latitude: -33.8688, longitude: 151.2093 },
  'San Francisco': { latitude: 37.7749, longitude: -122.4194 },
  'Los Angeles': { latitude: 34.0522, longitude: -118.2437 },
  'Chicago': { latitude: 41.8781, longitude: -87.6298 },
  'Miami': { latitude: 25.7617, longitude: -80.1918 },
};