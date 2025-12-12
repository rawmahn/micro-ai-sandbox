'use client';

import { AgentCanvas } from 'micro-ai-sandbox';
import { CITIES } from '@/lib/weather';

interface WeatherCanvasProps {
  code: string;
  width?: number;
  height?: number;
}

/**
 * Enhanced canvas component that provides weather API access to sandboxed code
 * via host functions
 */
export function WeatherCanvas({ code, width = 800, height = 600 }: WeatherCanvasProps) {
  // Host functions that can be called from the sandbox
  const hostFunctions = {
    fetchWeather: async (params: any) => {
      console.log('[WeatherCanvas] fetchWeather called with:', params);

      // Validate parameters, protect from misuse, etc

      const response = await fetch('/api/tools/weather', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params)
      });

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch weather data');
      }

      console.log('[WeatherCanvas] fetchWeather result:', result);
      return result;
    },

    getAvailableCities: async () => {
      return Object.keys(CITIES);
    },

    getCityCoordinates: async (city: string) => {
      return CITIES[city as keyof typeof CITIES] || null;
    },
  };

  return (
    <AgentCanvas
      code={code}
      style={{ width: `${width}px`, height: `${height}px` }}
      hostFunctions={hostFunctions}
      onError={(error) => {
        console.error('Sandbox error:', error);
      }}
      onMessage={(data: any) => {
        console.log('Sandbox message:', data);
      }}
    />
  );
}
