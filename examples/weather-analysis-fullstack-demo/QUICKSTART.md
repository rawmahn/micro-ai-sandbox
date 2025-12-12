# Quick Start Guide

Get the weather analysis demo running in 3 minutes!

## Prerequisites

- Node.js 18 or higher
- **One of the following**:
  - Anthropic API key from https://console.anthropic.com/
  - AWS account with Bedrock access

## Installation Steps

### 1. Install Dependencies

```bash
npm install
```

This will install:
- Next.js 14
- Vercel AI SDK
- Claude AI SDK (Anthropic + Bedrock)
- micro-ai-sandbox (from parent directory)
- Other required packages

### 2. Configure AI Provider

Create a `.env` file in this directory:

```bash
cp .env.example .env
```

**Option A: Using Anthropic API**
```env
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

**Option B: Using AWS Bedrock**
```env
AI_PROVIDER=bedrock
AWS_ACCESS_KEY_ID=your_aws_access_key_id
AWS_SECRET_ACCESS_KEY=your_aws_secret_access_key
AWS_REGION=us-east-1
```

**Important**: Never commit your `.env` file to git!

### 3. Start Development Server

```bash
npm run dev
```

The app will be available at: **http://localhost:3000**

## Using the App

1. Open http://localhost:3000 in your browser
2. Type a question about weather data in the chat
3. Watch as the AI agent:
   - Fetches weather data
   - Generates visualization code
   - Renders it in the canvas

### Example Questions

Try these to get started:

**Basic:**
- "Show me the temperature in New York for the last week"
- "What was the precipitation in London yesterday?"

**Visualizations:**
- "Create a temperature chart for San Francisco over the past 2 weeks"
- "Compare rainfall in Seattle and Miami last month"

**Advanced:**
- "Show me correlation between temperature and humidity in Chicago"
- "Analyze weather patterns in Tokyo for November 2024"

## Troubleshooting

### Port 3000 is already in use

Change the port:
```bash
npm run dev -- -p 3001
```

### API Key Error

Make sure:
1. `.env` file exists in the demo directory
2. `ANTHROPIC_API_KEY` is set correctly
3. You've restarted the dev server after editing `.env`

### Module Not Found Errors

Delete `node_modules` and `.next`, then reinstall:
```bash
rm -rf node_modules .next
npm install
```

### TypeScript Errors

Run type checking:
```bash
npm run typecheck
```

## Project Structure

```
├── app/
│   ├── api/chat/        → AI agent endpoint
│   ├── api/weather/     → Weather data API
│   └── page.tsx         → Main chat UI
├── components/
│   └── WeatherCanvas.tsx → Sandbox integration
├── lib/
│   └── weather.ts       → Weather API utils
└── .env                 → Your API key (don't commit!)
```

## Next Steps

- Read the full [README.md](./README.md) for detailed documentation
- Check out [open-meteo-historical-weather-api.md](./open-meteo-historical-weather-api.md) for available weather variables
- Explore the code to understand how micro-ai-sandbox works
- Customize the agent prompt in `app/api/chat/route.ts`

## Production Build

To create a production build:

```bash
npm run build
npm start
```

The production server will run on port 3000.

## Need Help?

- Check the main [README.md](./README.md)
- Review the [micro-ai-sandbox docs](../../README.md)
- Look at browser console for errors
- Check the Next.js terminal output for server errors

Happy coding! 🎉
