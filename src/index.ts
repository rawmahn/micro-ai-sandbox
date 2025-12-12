// React component
export { AgentCanvas } from './AgentCanvas';
export type { AgentCanvasProps, SandboxError, SandboxMessage, SandboxHandle } from './types';

// Imperative API (use without React)
export { Sandbox } from './Sandbox';
export type { SandboxOptions } from './Sandbox';

// Tool specifications for AI function calling
export {
  sandboxToolSpec,
  sandboxToolSpecClaude,
  createSandboxToolSpec,
  sandboxSystemPrompt,
  type SandboxToolParams
} from './tool-spec';
