import { useState, useRef } from 'react';
import { AgentCanvas } from 'micro-ai-sandbox';
import type { SandboxHandle } from 'micro-ai-sandbox';
import OpenAI from 'openai';
import './App.css';

const DEFAULT_CODE = `
// Initialize canvas
const canvas = document.createElement('canvas');
document.body.appendChild(canvas);
canvas.style.width = '100%';
canvas.style.height = '100%';
const ctx = canvas.getContext('2d');

let width = window.innerWidth;
let height = window.innerHeight;

function resize() {
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width;
  canvas.height = height;
}
window.addEventListener('resize', resize);
resize();

// State
let isDarkMode = false;
let objects = [
  { x: width/2, y: height/2, r: 30, color: 'hsl(200, 70%, 50%)', vx: 2, vy: 2, name: 'Blue Circle' },
  { x: width/3, y: height/3, r: 40, color: 'hsl(0, 70%, 50%)', vx: -1.5, vy: 1.5, name: 'Red Circle' }
];

// Animation loop
function draw() {
  // Background
  ctx.fillStyle = isDarkMode ? '#1a1a1a' : '#ffffff';
  ctx.fillRect(0, 0, width, height);
  
  // Update and draw objects
  objects.forEach(obj => {
    // Move
    obj.x += obj.vx;
    obj.y += obj.vy;
    
    // Bounce
    if (obj.x + obj.r > width || obj.x - obj.r < 0) obj.vx *= -1;
    if (obj.y + obj.r > height || obj.y - obj.r < 0) obj.vy *= -1;
    
    // Draw
    ctx.beginPath();
    ctx.arc(obj.x, obj.y, obj.r, 0, Math.PI * 2);
    ctx.fillStyle = obj.color;
    ctx.fill();
    ctx.strokeStyle = isDarkMode ? '#fff' : '#000';
    ctx.lineWidth = 2;
    ctx.stroke();
  });
  
  requestAnimationFrame(draw);
}

draw();

// Listen for theme changes from host
window.addEventListener('theme-change', (e) => {
  isDarkMode = e.detail.mode === 'dark';
});

// Handle clicks
canvas.addEventListener('click', async (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  
  // Check if clicked on an object
  const clickedObj = objects.find(obj => {
    const dx = obj.x - x;
    const dy = obj.y - y;
    return Math.sqrt(dx*dx + dy*dy) < obj.r;
  });
  
  if (clickedObj) {
    // Call host function
    await window.host.onObjectClick(clickedObj.name);
  } else {
    await window.host.onObjectClick('Background');
  }
});
`;

const SYSTEM_PROMPT = `You are a creative JavaScript coding assistant.
Generate valid JavaScript code that runs in a browser canvas environment.

CRITICAL REQUIREMENTS:
1. Create a canvas element and append it to document.body
2. Handle window resize events
3. Implement an animation loop using requestAnimationFrame
4. Be visually interesting and interactive
5. You MAY use external libraries from CDN if needed (e.g., Chart.js, Three.js)

REQUIRED BI-DIRECTIONAL COMMUNICATION:
6. MUST listen for 'theme-change' events and respond to them:
   window.addEventListener('theme-change', (e) => {
     const isDark = e.detail.mode === 'dark';
     // Update your colors/theme based on isDark
   });

7. MUST call window.host.onObjectClick(name) when interactive elements are clicked:
   canvas.addEventListener('click', async (e) => {
     // Determine what was clicked
     await window.host.onObjectClick('ElementName');
   });

Return ONLY the raw JavaScript code, no markdown formatting, no explanations.`;

function App() {
  const [code, setCode] = useState(DEFAULT_CODE);
  const [logs, setLogs] = useState<{ time: string, msg: string }[]>([]);
  const [apiKey, setApiKey] = useState('');
  const [modelName, setModelName] = useState('gpt-5.1');
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [lastClicked, setLastClicked] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showFullPrompt, setShowFullPrompt] = useState(false);

  const sandboxRef = useRef<SandboxHandle>(null);

  const addLog = (msg: string) => {
    setLogs(prev => [...prev.slice(-19), { time: new Date().toLocaleTimeString(), msg }]);
  };

  const hostFunctions = {
    onObjectClick: async (name: string) => {
      setLastClicked(name);
      addLog(`User clicked on: ${name}`);
      return true;
    }
  };

  const toggleTheme = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    // Send event to sandbox
    sandboxRef.current?.sendEvent('theme-change', { mode: newMode ? 'dark' : 'light' });
  };

  const generateCode = async () => {
    if (!apiKey) {
      alert('Please enter an OpenAI API Key');
      return;
    }
    if (!prompt) return;

    setIsGenerating(true);
    addLog('Generating code with ' + modelName + '...');

    try {
      const openai = new OpenAI({
        apiKey: apiKey,
        dangerouslyAllowBrowser: true // Required for client-side demo
      });

      const response = await openai.chat.completions.create({
        model: modelName,
        messages: [
          {
            role: "system",
            content: SYSTEM_PROMPT
          },
          {
            role: "user",
            content: prompt
          }
        ]
      });

      const generatedCode = response.choices[0].message.content;
      if (generatedCode) {
        // Strip markdown code blocks if present
        const cleanCode = generatedCode.replace(/^```javascript\n|^```js\n|^```\n|```$/gm, '');
        setCode(cleanCode);
        addLog('Code generated successfully!');
      }
    } catch (error: any) {
      console.error('Generation error:', error);
      addLog(`Error: ${error.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-content">
          <h1>🤖 Micro AI Sandbox Demo</h1>
          <p>Securely execute AI-generated JavaScript with bi-directional events and function calls</p>
        </div>
      </header>

      {/* Main Content */}
      <div className="main-content">
        {/* Control Panel */}
        <div className="control-panel">
          <div className="control-section">
            <h3>🔑 Configuration</h3>
            <div className="input-group">
              <label>OpenAI API Key</label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-..."
              />
            </div>

            {showAdvanced && (
              <div className="input-group">
                <label>Model</label>
                <input
                  type="text"
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  placeholder="gpt-5.1"
                />
              </div>
            )}

            <button
              className="link-button"
              onClick={() => setShowAdvanced(!showAdvanced)}
            >
              {showAdvanced ? '▼' : '▶'} Advanced Settings
            </button>
          </div>

          <div className="control-section">
            <h3>✨ Generate Visualization</h3>

            <div className="sample-prompts">
              <label>Quick Start Examples:</label>
              <button
                className="sample-btn"
                onClick={() => setPrompt("Create bouncing balls that change color when clicked. Support theme switching.")}
              >
                🎨 Bouncing Balls
              </button>
              <button
                className="sample-btn"
                onClick={() => setPrompt("Make a particle explosion system that spawns particles where you click. Support dark/light themes.")}
              >
                💥 Particle System
              </button>
              <button
                className="sample-btn"
                onClick={() => setPrompt("Create a simple snake game. Support theme changes and report score clicks.")}
              >
                🐍 Snake Game
              </button>
              <button
                className="sample-btn"
                onClick={() => setPrompt("Draw an animated sine wave that responds to mouse position. Support theme switching.")}
              >
                🌊 Wave Animation
              </button>
            </div>

            <div className="input-group">
              <label>User's Prompt</label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe what you want to create... (e.g., 'Create an interactive solar system with clickable planets')"
                rows={4}
              />
            </div>

            <button
              className="generate-btn"
              onClick={generateCode}
              disabled={isGenerating || !apiKey}
            >
              {isGenerating ? '⏳ Generating...' : '🚀 Generate'}
            </button>

            {!apiKey && (
              <div className="hint">💡 Add your OpenAI API key above to get started</div>
            )}

            <button
              className="link-button"
              onClick={() => setShowFullPrompt(!showFullPrompt)}
              style={{ marginTop: '12px' }}
            >
              {showFullPrompt ? '▼' : '▶'} Show Full Prompt
            </button>

            {showFullPrompt && (
              <div className="prompt-display">
                <div className="prompt-header">System Prompt sent to AI:</div>
                <pre className="prompt-content">{SYSTEM_PROMPT}</pre>
              </div>
            )}
          </div>

        </div>

        {/* Canvas Panel */}
        <div className="canvas-panel">
          <div className="section-label">🔒 Sandbox</div>
          <div className="canvas-wrapper" style={{
            backgroundColor: isDarkMode ? '#16213e' : '#fff',
            borderColor: isDarkMode ? '#0f3460' : '#e0e0e0'
          }}>
            <AgentCanvas
              code={code}
              contentType="javascript"
              sandboxRef={sandboxRef as any}
              hostFunctions={hostFunctions}
              onMessage={(msg) => addLog(`Message: ${JSON.stringify(msg)}`)}
              onError={(err) => addLog(`Error: ${err.message}`)}
              style={{ width: '100%', height: '100%', overflow: 'hidden' }}
            />
          </div>

          {/* Controls Bar */}
          <div className="section-label">🎮 Sandbox Interaction</div>
          <div className="controls-bar">
            <button className="theme-toggle-btn" onClick={toggleTheme}>
              {isDarkMode ? '☀️' : '🌙'} {isDarkMode ? 'Light' : 'Dark'} Mode
            </button>
            <div className="canvas-info">
              <span className="info-label">Last clicked:</span>
              <span className="info-value">{lastClicked || 'None yet'}</span>
            </div>
            <button className="reset-btn" onClick={() => setCode(DEFAULT_CODE)}>
              🔄 Reset
            </button>
          </div>

          <div className="logs-panel">
            <div className="logs-header">
              <span>📋 Activity Log</span>
              <button className="clear-btn" onClick={() => setLogs([])}>Clear</button>
            </div>
            <div className="logs-content">
              {logs.map((log, i) => (
                <div key={i} className="log-entry">
                  <span className="log-time">{log.time}</span>
                  <span className="log-msg">{log.msg}</span>
                </div>
              ))}
              {logs.length === 0 && (
                <div className="empty-logs">No activity yet. Try clicking on objects in the canvas!</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
