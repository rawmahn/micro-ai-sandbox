import { NextResponse } from 'next/server';
import { fetchWeather } from '@/lib/tools';

export const runtime = 'edge';

/**
 * GET endpoint for fetching weather data
 * Can be called from the sandbox or other clients
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const location = searchParams.get('location');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const variablesParam = searchParams.get('variables');
    const temperatureUnit = searchParams.get('temperatureUnit') as 'celsius' | 'fahrenheit' | null;
    const latitude = searchParams.get('latitude');
    const longitude = searchParams.get('longitude');

    if (!location || !startDate || !endDate || !variablesParam) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required parameters: location, startDate, endDate, variables'
        },
        { status: 400 }
      );
    }

    const variables = variablesParam.split(',').map(v => v.trim());

    const params: any = {
      location,
      startDate,
      endDate,
      variables,
      temperatureUnit: temperatureUnit || 'celsius',
    };

    if (location === 'custom') {
      if (!latitude || !longitude) {
        return NextResponse.json(
          { success: false, error: 'Custom location requires latitude and longitude' },
          { status: 400 }
        );
      }
      params.latitude = parseFloat(latitude);
      params.longitude = parseFloat(longitude);
    }

    const result = await fetchWeather(params);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Weather tool error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

/**
 * POST endpoint for fetching weather data with JSON body
 * Preferred for sandbox usage
 */
export async function POST(req: Request) {
  try {
    const params = await req.json();
    const result = await fetchWeather(params);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Weather tool error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
