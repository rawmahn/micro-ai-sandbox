/**
 * Tool specification for AI agents to use the sandbox
 * This provides a standardized interface for AI models to generate and execute code
 */

/**
 * Function calling / tool specification for the sandbox
 * Compatible with OpenAI, Anthropic, and other function calling APIs
 */
export const sandboxToolSpec = {
  type: 'function' as const,
  function: {
    name: 'execute_in_sandbox',
    description: `Execute code in a secure, isolated sandbox environment. Use this to run user-generated code, create visualizations, build interactive components, or render HTML pages safely.

The sandbox provides:
- Complete isolation from the parent page
- No access to cookies, localStorage, or sensitive data
- Optional network access control
- Automatic error handling and reporting
- Support for both JavaScript code and complete HTML pages
- Pre-loaded Chart.js library for data visualizations

Perfect for:
- Data visualizations (charts, graphs, dashboards)
- Interactive UI components
- HTML/CSS demos and prototypes
- Canvas-based graphics and animations
- Safe execution of user-provided code`,
    parameters: {
      type: 'object',
      properties: {
        code: {
          type: 'string',
          description: `The code to execute in the sandbox. Can be either:
- JavaScript code (when content_type is 'javascript'): Will be executed in a minimal HTML environment with Chart.js available
- Complete HTML document (when content_type is 'html'): Full HTML page with inline CSS and JavaScript

Examples:
JavaScript: "const canvas = document.createElement('canvas'); document.body.appendChild(canvas); new Chart(canvas, {...})"
HTML: "<!DOCTYPE html><html><head><style>...</style></head><body>...</body></html>"`
        },
        content_type: {
          type: 'string',
          enum: ['javascript', 'html'],
          description: `Type of content being provided:
- 'javascript': Plain JavaScript code that will be wrapped in an HTML template
- 'html': Complete HTML document with optional inline CSS and JavaScript

Default: 'javascript'`
        },
        description: {
          type: 'string',
          description: 'Optional description of what this code does. Helps with debugging and user understanding.'
        }
      },
      required: ['code']
    }
  }
};

/**
 * Anthropic Claude tool specification format
 */
export const sandboxToolSpecClaude = {
  name: 'execute_in_sandbox',
  description: `Execute code in a secure, isolated sandbox environment. Use this to run user-generated code, create visualizations, build interactive components, or render HTML pages safely.

The sandbox provides:
- Complete isolation from the parent page
- No access to cookies, localStorage, or sensitive data
- Optional network access control
- Automatic error handling and reporting
- Support for both JavaScript code and complete HTML pages
- Pre-loaded Chart.js library for data visualizations

Perfect for:
- Data visualizations (charts, graphs, dashboards)
- Interactive UI components
- HTML/CSS demos and prototypes
- Canvas-based graphics and animations
- Safe execution of user-provided code`,
  input_schema: {
    type: 'object',
    properties: {
      code: {
        type: 'string',
        description: `The code to execute in the sandbox. Can be either:
- JavaScript code (when content_type is 'javascript'): Will be executed in a minimal HTML environment with Chart.js available
- Complete HTML document (when content_type is 'html'): Full HTML page with inline CSS and JavaScript

Examples:
JavaScript: "const canvas = document.createElement('canvas'); document.body.appendChild(canvas); new Chart(canvas, {...})"
HTML: "<!DOCTYPE html><html><head><style>...</style></head><body>...</body></html>"`
      },
      content_type: {
        type: 'string',
        enum: ['javascript', 'html'],
        description: `Type of content being provided:
- 'javascript': Plain JavaScript code that will be wrapped in an HTML template
- 'html': Complete HTML document with optional inline CSS and JavaScript

Default: 'javascript'`
      },
      description: {
        type: 'string',
        description: 'Optional description of what this code does. Helps with debugging and user understanding.'
      }
    },
    required: ['code']
  }
};

/**
 * Type for tool execution parameters
 */
export interface SandboxToolParams {
  code: string;
  content_type?: 'javascript' | 'html';
  description?: string;
}

/**
 * Helper function to create a custom tool spec with additional configuration
 */
export function createSandboxToolSpec(options?: {
  /** Custom tool name (default: 'execute_in_sandbox') */
  name?: string;
  /** Additional description to append */
  additionalDescription?: string;
  /** Whether to include network access in the description */
  includeNetworkAccess?: boolean;
  /** Custom libraries available in the sandbox */
  availableLibraries?: string[];
}) {
  const {
    name = 'execute_in_sandbox',
    additionalDescription = '',
    includeNetworkAccess = false,
    availableLibraries = ['Chart.js']
  } = options || {};

  const librariesText = availableLibraries.length > 0
    ? `- Pre-loaded libraries: ${availableLibraries.join(', ')}\n`
    : '';

  const networkText = includeNetworkAccess
    ? '- Network access enabled for API calls\n'
    : '- No network access (isolated environment)\n';

  const baseDescription = `Execute code in a secure, isolated sandbox environment. Use this to run user-generated code, create visualizations, build interactive components, or render HTML pages safely.

The sandbox provides:
- Complete isolation from the parent page
- No access to cookies, localStorage, or sensitive data
${networkText}- Automatic error handling and reporting
- Support for both JavaScript code and complete HTML pages
${librariesText}
Perfect for:
- Data visualizations (charts, graphs, dashboards)
- Interactive UI components
- HTML/CSS demos and prototypes
- Canvas-based graphics and animations
- Safe execution of user-provided code

${additionalDescription}`;

  return {
    type: 'function' as const,
    function: {
      name,
      description: baseDescription,
      parameters: {
        type: 'object',
        properties: {
          code: {
            type: 'string',
            description: `The code to execute in the sandbox. Can be either:
- JavaScript code (when content_type is 'javascript'): Will be executed in a minimal HTML environment
- Complete HTML document (when content_type is 'html'): Full HTML page with inline CSS and JavaScript`
          },
          content_type: {
            type: 'string',
            enum: ['javascript', 'html'],
            description: `Type of content being provided:
- 'javascript': Plain JavaScript code that will be wrapped in an HTML template
- 'html': Complete HTML document with optional inline CSS and JavaScript

Default: 'javascript'`
          },
          description: {
            type: 'string',
            description: 'Optional description of what this code does. Helps with debugging and user understanding.'
          }
        },
        required: ['code']
      }
    }
  };
}

/**
 * Example system prompt to include with your AI agent
 */
export const sandboxSystemPrompt = `You have access to a secure sandbox environment where you can execute code safely.

When generating code for the sandbox:
1. For simple visualizations or data displays, use content_type='javascript' and generate concise JavaScript code
2. For complete pages or complex layouts, use content_type='html' and generate full HTML documents
3. Always include a description explaining what the code does
4. Chart.js is available globally - use it for charts and graphs
5. The sandbox has no network access by default, so don't make API calls unless explicitly enabled
6. Code runs in isolation - it cannot access the parent page or user data

Example JavaScript usage:
\`\`\`
{
  "code": "const canvas = document.createElement('canvas'); canvas.width = 400; canvas.height = 400; document.body.appendChild(canvas); new Chart(canvas, { type: 'bar', data: { labels: ['Jan', 'Feb', 'Mar'], datasets: [{ label: 'Sales', data: [12, 19, 15] }] } })",
  "content_type": "javascript",
  "description": "Bar chart showing Q1 sales data"
}
\`\`\`

Example HTML usage:
\`\`\`
{
  "code": "<!DOCTYPE html><html><head><style>body { font-family: Arial; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px; } .card { background: rgba(255,255,255,0.1); padding: 20px; border-radius: 10px; }</style></head><body><div class='card'><h1>Dashboard</h1><p>Welcome to your analytics dashboard</p></div></body></html>",
  "content_type": "html",
  "description": "Modern dashboard landing page with gradient background"
}
\`\`\``;
