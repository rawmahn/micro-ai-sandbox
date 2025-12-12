export interface AgentCanvasProps {
  /**
   * The content to execute in the sandbox
   * Can be JavaScript code or full HTML depending on contentType
   */
  code: string;

  /**
   * Type of content being provided
   * - 'javascript': Execute as JavaScript code (default)
   * - 'html': Render as complete HTML document
   */
  contentType?: 'javascript' | 'html';

  /**
   * Allow network access (fetch, XHR) - default: false
   */
  allowNetwork?: boolean;

  /**
   * Allow cookie access - default: false
   */
  allowCookies?: boolean;

  /**
   * Callback when runtime errors occur in the sandbox
   */
  onError?: (error: SandboxError) => void;

  /**
   * Callback when code inside sandbox emits messages via window.emit()
   */
  onMessage?: (data: any) => void;

  /**
   * Functions that can be called from the sandbox
   * These will be available as window.host.functionName() in the sandbox
   */
  hostFunctions?: Record<string, (...args: any[]) => any | Promise<any>>;

  /**
   * Ref to access sandbox methods (sendEvent, callFunction)
   */
  sandboxRef?: React.RefObject<SandboxHandle>;

  /**
   * Custom CSS class for the container
   */
  className?: string;

  /**
   * Custom inline styles for the container
   */
  style?: React.CSSProperties;

  /**
   * Custom inline styles for the iframe
   */
  iframeStyle?: React.CSSProperties;

  /**
   * Enable developer mode with code viewer toggle
   */
  developerMode?: boolean;
}

export interface SandboxError {
  /**
   * Error message
   */
  message: string;

  /**
   * Line number where error occurred (if available)
   */
  line?: number;

  /**
   * Column number where error occurred (if available)
   */
  column?: number;

  /**
   * Stack trace (if available)
   */
  stack?: string;

  /**
   * Error type (e.g., 'SyntaxError', 'ReferenceError')
   */
  type?: string;
}

export interface SandboxMessage {
  type: 'error' | 'emit' | 'ready' | 'call-host-function' | 'host-function-response';
  payload?: any;
  callId?: string;
}

/**
 * Handle to interact with the sandbox from the host
 */
export interface SandboxHandle {
  /**
   * Send an event to the sandbox
   * The event will be dispatched as a CustomEvent with the given name and data
   */
  sendEvent: (eventName: string, data?: any) => void;

  /**
   * Call a function in the sandbox (if it's defined on window)
   * Returns a promise that resolves with the function's return value
   * @param functionName - Name of the function to call
   * @param args - Arguments to pass to the function
   * @param doIncludeTransfer - Whether to use transferable objects (default: false)
   * @param timeoutMs - Timeout in milliseconds (default: 5000)
   */
  callFunction: (functionName: string, args: any[], doIncludeTransfer?: boolean, timeoutMs?: number) => Promise<any>;
}
