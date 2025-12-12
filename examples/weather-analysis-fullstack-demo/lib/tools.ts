/**
 * Tool implementations for the agent
 * These are exposed both as AI tools and as sandbox host functions
 */

import { fetchWeatherData, CITIES } from './weather';

export interface FetchWeatherParams {
  location: string;
  latitude?: number;
  longitude?: number;
  startDate: string;
  endDate: string;
  variables: string[];
  temperatureUnit?: 'celsius' | 'fahrenheit';
}

/**
 * Fetch daily weather data
 * This function is exposed to both the AI agent (as a tool) and the sandbox (as a host function)
 */
export async function fetchWeather(params: FetchWeatherParams) {
  const {
    location,
    latitude,
    longitude,
    startDate,
    endDate,
    variables,
    temperatureUnit = 'celsius',
  } = params;

  let coords = { latitude: 0, longitude: 0 };

  if (location === 'custom') {
    if (latitude === undefined || longitude === undefined) {
      throw new Error('Latitude and longitude required for custom location');
    }
    coords = { latitude, longitude };
  } else {
    const cityCoords = CITIES[location as keyof typeof CITIES];
    if (!cityCoords) {
      throw new Error(`Unknown city: ${location}. Available cities: ${Object.keys(CITIES).join(', ')}`);
    }
    coords = cityCoords;
  }

  const data = await fetchWeatherData({
    latitude: coords.latitude,
    longitude: coords.longitude,
    startDate,
    endDate,
    daily: variables,
    temperatureUnit,
  });

  return {
    success: true,
    data,
    summary: {
      location: location === 'custom' ? `${latitude}, ${longitude}` : location,
      dateRange: `${startDate} to ${endDate}`,
      dataPoints: data.daily?.time.length || 0,
    },
  };
}

/**
 * Get list of available cities with coordinates
 */
export function getAvailableCities() {
  return Object.keys(CITIES);
}

/**
 * Get coordinates for a city
 */
export function getCityCoordinates(city: string) {
  return CITIES[city as keyof typeof CITIES] || null;
}
