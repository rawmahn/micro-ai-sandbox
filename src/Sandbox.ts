import {SandboxError, SandboxMessage, SandboxHandle} from './types';
import {createSandboxHTML} from './harness';

export interface SandboxOptions {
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
     * Ignored if `csp` is provided
     */
    allowNetwork?: boolean;

    /**
     * Allow cookie access - default: false
     * Ignored if `csp` is provided
     */
    allowCookies?: boolean;

    /**
     * Custom Content Security Policy string
     * If provided, this completely overrides the CSP generated from allowNetwork/allowCookies
     * @example
     * csp: "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; connect-src https://api.example.com; img-src * data: blob:"
     */
    csp?: string;

    /**
     * Callback when runtime errors occur in the sandbox
     */
    onError?: (error: SandboxError) => void;

    /**
     * Callback when code inside sandbox emits messages via window.emit()
     */
    onMessage?: (data: any) => void;

    /**
     * Callback when sandbox is ready
     */
    onReady?: () => void;

    /**
     * Functions that can be called from the sandbox
     * These will be available as window.host.functionName() in the sandbox
     */
    hostFunctions?: Record<string, (...args: any[]) => any | Promise<any>>;

    /**
     * Container element to mount the iframe in
     * If not provided, you can manually mount it later using getIframe()
     */
    container?: HTMLElement;

    /**
     * Custom inline styles for the iframe
     */
    iframeStyle?: Partial<CSSStyleDeclaration>;
}

/**
 * Sandbox provides a pure JavaScript API to create and control
 * sandboxed execution environments without requiring React.
 *
 * @example
 * ```js
 * // Simple usage
 * const sandbox = new Sandbox({
 *   code: 'console.log("Hello from sandbox!")',
 *   container: document.getElementById('sandbox-container'),
 *   onMessage: (data) => console.log('Message:', data)
 * });
 *
 * // Manual mounting
 * const sandbox = new Sandbox({
 *   code: 'window.myFunction = () => "Hello!"'
 * });
 * const iframe = sandbox.getIframe();
 * iframe.style.width = '100%';
 * iframe.style.height = '500px';
 * document.body.appendChild(iframe);
 *
 * // Call sandbox functions
 * const result = await sandbox.callFunction('myFunction', []);
 *
 * // Clean up
 * sandbox.destroy();
 * ```
 */
export class Sandbox implements SandboxHandle {
    private iframe: HTMLIFrameElement | null = null;
    private blobUrl: string | null = null;

    // We populate some options with defaults, so some become "required"
    private options: Required<Omit<SandboxOptions, 'container' | 'iframeStyle' | 'onReady' | 'csp'>> & {
        container?: HTMLElement;
        iframeStyle?: Partial<CSSStyleDeclaration>;
        onReady?: () => void;
        csp?: string;
    };

    private messageListener: ((event: MessageEvent) => void) | null = null;
    private pendingCalls = new Map<string, { resolve: (value: any) => void; reject: (error: any) => void }>();
    private currentError: SandboxError | null = null;

    constructor(options: SandboxOptions) {
        this.options = {
            contentType: 'javascript',
            allowNetwork: false,
            allowCookies: false,
            onError: () => {
            },
            onMessage: () => {
            },
            hostFunctions: {},
            ...options,
        };

        this.initialize();
    }

    /**
     * Initialize the sandbox by creating the iframe and setting up message handling
     */
    private initialize(): void {
        // Create iframe element
        this.iframe = document.createElement('iframe');

        // Set sandbox attributes
        const sandboxAttr = [
            'allow-scripts',
            this.options.allowNetwork && 'allow-same-origin',
        ]
            .filter(Boolean)
            .join(' ');

        this.iframe.setAttribute('sandbox', sandboxAttr);
        this.iframe.setAttribute('title', 'Agent Canvas Sandbox');

        // Apply default styles
        this.iframe.style.width = '100%';
        this.iframe.style.height = '100%';
        this.iframe.style.border = 'none';

        // Apply custom styles if provided
        if (this.options.iframeStyle) {
            Object.assign(this.iframe.style, this.options.iframeStyle);
        }

        // Mount to container if provided
        if (this.options.container) {
            this.options.container.appendChild(this.iframe);
        }

        // Set up message listener
        this.messageListener = this.handleMessage.bind(this);
        window.addEventListener('message', this.messageListener);

        // Execute the code
        this.executeCode(this.options.code);
    }

    /**
     * Handle messages from the sandbox iframe
     */
    private async handleMessage(event: MessageEvent): Promise<void> {
        // Security: Only accept messages from blob: URLs or null origin (blob iframes have null origin)
        // TODO: this is not sufficient to handle multiple sandboxes
        if (event.origin !== 'null' && !event.origin.startsWith('blob:')) {
            return;
        }

        const message: SandboxMessage = event.data;

        // Validate that the message has the expected structure
        if (!message || typeof message !== 'object' || !message.type) {
            return;
        }

        if (message.type === 'error') {
            const error = message.payload as SandboxError;
            this.currentError = error;
            this.options.onError(error);
        } else if (message.type === 'emit') {
            this.options.onMessage(message.payload);
        } else if (message.type === 'ready') {
            // Sandbox is ready, clear any previous errors
            this.currentError = null;
            this.options.onReady?.();
        } else if (message.type === 'call-host-function') {


            // Sandbox wants to call a host function
            const {functionName, args, callId} = message.payload;


            if (this.options.hostFunctions[functionName]) {
                try {
                    const result = await this.options.hostFunctions[functionName](...args);
                    // Send result back to sandbox
                    this.iframe?.contentWindow?.postMessage({
                        type: 'host-function-response',
                        callId,
                        success: true,
                        result
                    }, '*');
                } catch (error) {
                    // Send error back to sandbox
                    this.iframe?.contentWindow?.postMessage({
                        type: 'host-function-response',
                        callId,
                        success: false,
                        error: error instanceof Error ? error.message : String(error)
                    }, '*');
                }
            } else {
                // Function not found
                this.iframe?.contentWindow?.postMessage({
                    type: 'host-function-response',
                    callId,
                    success: false,
                    error: `Host function '${functionName}' not found`
                }, '*');
            }
        } else if (message.type === 'host-function-response') {
            // Response from sandbox for a function call we made
            const {callId, success, result, error} = message as any;

            // Check if callId is defined
            if (!callId) return;

            const pending = this.pendingCalls.get(callId);
            if (pending) {
                if (success) {
                    pending.resolve(result);
                } else {
                    pending.reject(new Error(error));
                }
                this.pendingCalls.delete(callId);
            }
        }
    }

    /**
     * Execute code in the sandbox
     */
    private executeCode(code: string): void {
        if (!code.trim()) {
            return;
        }

        // Clean up old blob URL
        if (this.blobUrl) {
            URL.revokeObjectURL(this.blobUrl);
        }

        // Generate sandbox HTML with security settings
        const sandboxHTML = createSandboxHTML({
            code,
            contentType: this.options.contentType,
            allowNetwork: this.options.allowNetwork,
            allowCookies: this.options.allowCookies,
            customCSP: this.options.csp,
        });

        // Create blob URL with unique origin
        const blob = new Blob([sandboxHTML], {type: 'text/html'});
        this.blobUrl = URL.createObjectURL(blob);


        // TODO: race condition if executeCode is called multiple times quickly. Obviously setting src before onLoad of previous load completes can cause issues.
        // Load into iframe
        if (this.iframe) {
            // console.log(`Loading sandbox iframe with blob URL: ${this.blobUrl}`);
            this.iframe.src = this.blobUrl;
        }
    }

    /**
     * Send an event to the sandbox
     * The event will be dispatched as a CustomEvent with the given name and data
     */
    sendEvent(eventName: string, data?: any): void {
        this.iframe?.contentWindow?.postMessage({
            type: 'host-event',
            payload: {eventName, data}
        }, '*');
    }

    /**
     * Call a function in the sandbox (if it's defined on window)
     * Returns a promise that resolves with the function's return value
     */
    callFunction(functionName: string, args: any[], doIncludeTransfer = false, timeoutMs = 5000): Promise<any> {
        return new Promise((resolve, reject) => {
            // Check if iframe is still valid
            if (!this.iframe || !this.iframe.contentWindow) {
                reject(new Error('Sandbox iframe not available'));
                return;
            }

            const callId = `call-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
            this.pendingCalls.set(callId, {resolve, reject});

            try {
                this.iframe.contentWindow.postMessage({
                    type: 'call-sandbox-function',
                    payload: {functionName, args, callId, doIncludeTransfer}
                }, '*');
            } catch (error) {
                // If postMessage fails, clean up and reject immediately
                this.pendingCalls.delete(callId);
                console.error(`Error sending message to sandbox: ${error instanceof Error ? error.message : String(error)}`);
                reject(new Error(`Failed to send message to sandbox: ${error instanceof Error ? error.message : String(error)}`));
                return;
            }

            // Timeout after specified milliseconds
            setTimeout(() => {
                if (this.pendingCalls.has(callId)) {
                    this.pendingCalls.delete(callId);
                    reject(new Error(`Function call to '${functionName}' timed out after ${timeoutMs}ms`));
                }
            }, timeoutMs);
        });
    }

    /**
     * Reject all pending function calls and clear the map
     */
    private cancelPendingCalls(reason: string): void {
        for (const [callId, {reject}] of this.pendingCalls.entries()) {
            reject(new Error(reason));
        }
        this.pendingCalls.clear();
    }

    /**
     * Update the code in the sandbox
     */
    updateCode(code: string): void {
        this.options.code = code;

        // Reject all pending function calls since we're reloading the sandbox
        this.cancelPendingCalls('Sandbox code updated, function call cancelled');

        this.executeCode(code);
    }

    /**
     * Get the iframe element
     * Use this to mount the iframe to your DOM or apply custom styling
     */
    getIframe(): HTMLIFrameElement | null {
        return this.iframe;
    }

    /**
     * Get the current error (if any)
     */
    getError(): SandboxError | null {
        return this.currentError;
    }

    /**
     * Destroy the sandbox and clean up resources
     */
    destroy(): void {
        // Reject all pending function calls since we're destroying the sandbox
        this.cancelPendingCalls('Sandbox destroyed, function call cancelled');

        // Remove message listener
        if (this.messageListener) {
            window.removeEventListener('message', this.messageListener);
            this.messageListener = null;
        }

        // Clean up blob URL
        if (this.blobUrl) {
            URL.revokeObjectURL(this.blobUrl);
            this.blobUrl = null;
        }

        // Remove iframe from DOM
        if (this.iframe) {
            if (this.iframe.parentElement) {
                this.iframe.parentElement.removeChild(this.iframe);
            }
            this.iframe = null;
        }
    }
}
