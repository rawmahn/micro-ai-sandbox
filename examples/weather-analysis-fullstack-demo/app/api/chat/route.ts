import { streamText, tool } from 'ai';
import { z } from 'zod';
import { WEATHER_VARIABLES, CITIES } from '@/lib/weather';
import { getAIModel, getAIProvider } from '@/lib/ai-provider';
import { fetchWeather } from '@/lib/tools';

export const runtime = 'edge';
export const maxDuration = 30;

const systemPrompt = `You are a helpful weather data analyst assistant. You help users explore and visualize historical weather data.

You have access to:
1. fetchWeather tool - to query daily historical weather data from Open-Meteo API
2. generateVisualization tool - to create interactive HTML/JavaScript visualizations

When users ask about weather:
1. Use fetchWeather to get the daily data they need
2. Analyze the data and provide insights
3. If visualization would be helpful, use generateVisualization to create interactive charts

Available daily weather variables: ${Object.values(WEATHER_VARIABLES.daily).flat().join(', ')}

Available cities with coordinates: ${Object.keys(CITIES).join(', ')}

When generating visualizations:
- Use vanilla JavaScript and Canvas API
- Create interactive, responsive visualizations
- Include axis labels, legends, and titles
- Create a canvas element and draw on it
- Use host.fetchWeather() to call the weather API from sandbox
- Use window.emit() to send events back to the parent

Example visualization code structure:
\`\`\`javascript
// Fetch weather data using host function
const weatherData = await host.fetchWeather({
  location: 'New York',
  startDate: '2024-12-01',
  endDate: '2024-12-10',
  variables: ['temperature_2m_max', 'temperature_2m_min']
});

// Create canvas for drawing
const canvas = document.createElement('canvas');
canvas.width = 800;
canvas.height = 600;
document.body.appendChild(canvas);

const ctx = canvas.getContext('2d');

// Draw visualization using the weather data
const temps = weatherData.data.daily.temperature_2m_max;
temps.forEach((temp, i) => {
  ctx.fillRect(50 + i * 20, 500 - temp * 3, 15, temp * 3);
});
\`\`\`
`;

export async function POST(req: Request) {
  const { messages } = await req.json();

  // Use configured AI provider (Anthropic or Bedrock)
  const aiProvider = getAIProvider();
  console.log(`[Chat API] Using AI provider: ${aiProvider}`);

  const result = await streamText({
    model: getAIModel('sonnet'),
    system: systemPrompt,
    messages,
    tools: {
      fetchWeather: tool({
        description: 'Fetch daily historical weather data for a location and date range. Returns daily aggregates like max/min temperature, precipitation totals, etc.',
        parameters: z.object({
          location: z.string().describe('City name or "custom" for custom coordinates'),
          latitude: z.number().optional().describe('Latitude (required if location is "custom")'),
          longitude: z.number().optional().describe('Longitude (required if location is "custom")'),
          startDate: z.string().describe('Start date in YYYY-MM-DD format'),
          endDate: z.string().describe('End date in YYYY-MM-DD format'),
          variables: z.array(z.string()).describe('Daily weather variables to fetch (e.g., temperature_2m_max, precipitation_sum)'),
          temperatureUnit: z.enum(['celsius', 'fahrenheit']).optional().default('celsius'),
        }),
        execute: async (params) => {
          return await fetchWeather(params);
        },
      }),
      generateVisualization: tool({
        description: 'Generate JavaScript code to visualize data in the sandbox. The code will have access to sandbox.canvas and data from weather queries.',
        parameters: z.object({
          code: z.string().describe('JavaScript code that uses sandbox.canvas to create visualization'),
          description: z.string().describe('Brief description of what this visualization shows'),
        }),
        execute: async ({ code, description }) => {
          return {
            success: true,
            code,
            description,
            message: 'Visualization code generated. The frontend will execute this in the sandbox.',
          };
        },
      }),
    },
    maxSteps: 10,
  });

  return result.toDataStreamResponse();
}
