# Weather Analysis Demo

An interactive weather data analysis application that demonstrates how **micro-ai-sandbox** can be embedded into an AI agent to enable users to securely build ad-hoc analytics with controlled access to external APIs, mitigating prompt injection, XSS, and untrusted code execution risks.

![Demo Screenshot](weather_analytics_app.png)

## Features

### Core Capabilities
1. **Conversational Data Exploration** - Ask questions about weather data in natural language
2. **AI-Generated Visualizations** - Agent creates custom JavaScript visualizations based on your requests
3. **Secure Code Execution** - All AI-generated code runs in a sandboxed environment (micro-ai-sandbox)
4. **Real Weather Data** - Access to 90TB of historical weather data via Open-Meteo API (1940-present)

### Technical Highlights
- **Agent Framework**: Vercel AI SDK with Claude 3.5 Sonnet
- **Frontend**: Next.js 14 (App Router) + React 18 + TypeScript
- **Sandbox**: micro-ai-sandbox for secure code execution
- **Data Source**: Open-Meteo Historical Weather API (free, no API key required)

## Architecture

```
User Input → AI Agent (Claude) → Tool Calls:
                                  ├─ fetchWeather (query weather data)
                                  └─ generateVisualization (create viz code)
                                                             ↓
Sandboxed JS Code → WeatherCanvas (micro-ai-sandbox) → Canvas Rendering
```

### Data Flow
1. User asks about weather data in chat
2. AI agent uses `fetchWeather` tool to query Open-Meteo API
3. Agent analyzes data and generates visualization code
4. Code executes in micro-ai-sandbox with access to weather API
5. Visualization renders on canvas in real-time

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- **One of the following**:
  - Anthropic API key ([get one here](https://console.anthropic.com/))
  - AWS Account with Bedrock access ([setup guide](https://docs.aws.amazon.com/bedrock/))

### Installation

1. **Navigate to demo directory**
   ```bash
   cd micro-ai-sandbox/examples/weather-analysis-fullstack-demo
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```

   **Option A: Using Anthropic API (Direct)**
   ```env
   AI_PROVIDER=anthropic
   ANTHROPIC_API_KEY=your_api_key_here
   ```

   **Option B: Using AWS Bedrock**
   ```env
   AI_PROVIDER=bedrock
   AWS_ACCESS_KEY_ID=your_aws_access_key_id
   AWS_SECRET_ACCESS_KEY=your_aws_secret_access_key
   AWS_REGION=us-east-1
   ```

4. **Run development server**
   ```bash
   npm run dev
   ```

5. **Open in browser**
   ```
   http://localhost:3000
   ```

## Usage Examples

Try these prompts in the chat:

### Basic Queries
- "Show me the temperature in New York for the last week"
- "What was the precipitation in London last month?"
- "Get daily temperature data for Tokyo from Nov 1-15, 2024"

### Visualizations
- "Visualize the temperature trend in San Francisco over the past 2 weeks"
- "Create a chart comparing precipitation in London and Paris last month"
- "Show me a graph of temperature and humidity for Miami last week"

### Advanced Analysis
- "Compare temperature variations between Chicago and Miami"
- "Analyze rainfall patterns in Seattle vs Los Angeles"
- "Show correlation between temperature and precipitation"

## Project Structure

```
weather-analysis-fullstack-demo/
├── app/
│   ├── api/
│   │   ├── chat/route.ts        # AI agent endpoint (AI SDK)
│   │   └── weather/route.ts     # Weather data API
│   ├── page.tsx                 # Main chat interface
│   ├── page.module.css          # Styles
│   ├── layout.tsx               # Root layout
│   └── globals.css              # Global styles
├── components/
│   └── WeatherCanvas.tsx        # Sandbox wrapper with API access
├── lib/
│   └── weather.ts               # Weather API utilities
├── package.json
├── tsconfig.json
└── next.config.js
```

## Key Components

### Agent API (`app/api/chat/route.ts`)
- Implements conversational agent with Vercel AI SDK
- Provides two tools:
  - `fetchWeather` - Query historical weather data
  - `generateVisualization` - Generate canvas visualization code
- Uses Claude 3.5 Sonnet for natural language understanding

### Weather Canvas (`components/WeatherCanvas.tsx`)
- Wraps micro-ai-sandbox's `AgentCanvas`
- Injects weather API helper functions into sandbox
- Provides secure execution environment for AI-generated code

### Sandbox Code API
Code running in the sandbox has access to:

```javascript
// Fetch weather data
const data = await fetchWeather({
  latitude: 40.7128,
  longitude: -74.0060,
  startDate: '2024-11-01',
  endDate: '2024-11-15',
  hourly: ['temperature_2m', 'precipitation'],
  daily: ['temperature_2m_max', 'precipitation_sum']
});

// Draw on canvas
const ctx = sandbox.canvas.getContext('2d');
ctx.fillText('Hello', 100, 100);

// Set animation duration (optional)
sandbox.setDuration(3000); // 3 seconds

// City coordinates helper
const coords = CITIES['New York']; // { latitude: 40.7128, longitude: -74.0060 }
```

## AI Provider Configuration

This demo supports two AI providers for maximum flexibility:

### Anthropic API (Direct)
- **Pros**: Simple setup, direct access to latest models
- **Cons**: Requires Anthropic API key
- **Setup**: Set `AI_PROVIDER=anthropic` and `ANTHROPIC_API_KEY`

### AWS Bedrock
- **Pros**: Enterprise features, AWS integration, global model access
- **Cons**: Requires AWS account and Bedrock permissions
- **Setup**: Set `AI_PROVIDER=bedrock` and AWS credentials
- **Models Used**:
  - Haiku: `global.anthropic.claude-haiku-4-5-20251001-v1:0`
  - Sonnet: `global.anthropic.claude-sonnet-4-5-20250929-v1:0`
  - Opus: `global.anthropic.claude-opus-4-5-20251101-v1:0`

The provider is configured in `lib/ai-provider.ts` and automatically selected based on the `AI_PROVIDER` environment variable.

## Available Weather Variables

### Hourly Data
- **Temperature**: `temperature_2m`, `apparent_temperature`
- **Precipitation**: `precipitation`, `rain`, `snowfall`
- **Wind**: `wind_speed_10m`, `wind_direction_10m`, `wind_gusts_10m`
- **Humidity**: `relative_humidity_2m`, `dew_point_2m`
- **Pressure**: `surface_pressure`, `pressure_msl`
- **Solar**: `shortwave_radiation`, `direct_radiation`, `diffuse_radiation`

### Daily Data
- **Temperature**: `temperature_2m_max`, `temperature_2m_min`, `temperature_2m_mean`
- **Precipitation**: `precipitation_sum`, `rain_sum`, `snowfall_sum`
- **Sun**: `sunrise`, `sunset`, `sunshine_duration`, `daylight_duration`

See [open-meteo-historical-weather-api.md](./open-meteo-historical-weather-api.md) for complete documentation.

## Security

This demo showcases **micro-ai-sandbox**'s security features:

- ✅ **Iframe Isolation** - Code runs in sandboxed iframe
- ✅ **Blob URLs** - No network access from sandbox
- ✅ **CSP Headers** - Content Security Policy enforcement
- ✅ **Message Bridge** - Controlled communication channel
- ✅ **No DOM Access** - Sandbox can't access parent page

AI-generated code is inherently unpredictable, but micro-ai-sandbox ensures it can't:
- Access user data or cookies
- Make arbitrary network requests
- Modify the parent application
- Execute malicious scripts

## Technologies Used

- **Next.js 14** - React framework with App Router
- **Vercel AI SDK** - AI agent framework
- **Claude AI** - Language models via:
  - Anthropic API (direct)
  - AWS Bedrock (global models)
- **Micro-ai-sandbox** - Secure AI-generated code execution
- **Open-Meteo API** - Historical weather data

## Development

### Build for Production
```bash
npm run build
npm start
```

### Type Checking
```bash
npm run typecheck
```

### Linting
```bash
npm run lint
```

## Troubleshooting

### API Key Issues
- Ensure `ANTHROPIC_API_KEY` is set in `.env`
- Restart dev server after changing `.env`

### Canvas Not Rendering
- Check browser console for errors
- Ensure visualization code calls `sandbox.canvas.getContext('2d')`
- Verify code syntax is valid JavaScript

### Weather Data Not Loading
- Check network tab for API errors
- Verify date format is `YYYY-MM-DD`
- Ensure coordinates are valid (latitude: -90 to 90, longitude: -180 to 180)

## Learn More

- [micro-ai-sandbox Documentation](../../README.md)
- [Vercel AI SDK Docs](https://sdk.vercel.ai/docs)
- [Open-Meteo API Docs](https://open-meteo.com/en/docs/historical-weather-api)
- [Next.js Documentation](https://nextjs.org/docs)

## License

MIT

## Contributing

Contributions welcome! This is a demo application showcasing micro-ai-sandbox capabilities.

