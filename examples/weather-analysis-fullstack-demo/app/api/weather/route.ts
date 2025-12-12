import { NextResponse } from 'next/server';
import { fetchWeatherData } from '@/lib/weather';

export const runtime = 'edge';

export async function POST(req: Request) {
  try {
    const params = await req.json();
    const data = await fetchWeatherData(params);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Weather API error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}