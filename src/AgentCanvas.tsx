import React, {useEffect, useRef, useState, useImperativeHandle} from 'react';
import {AgentCanvasProps, SandboxError, SandboxHandle} from './types';
import {Sandbox} from './Sandbox';

export const AgentCanvas: React.FC<AgentCanvasProps> = ({
                                                            code,
                                                            contentType = 'javascript',
                                                            allowNetwork = false,
                                                            allowCookies = false,
                                                            onError,
                                                            onMessage,
                                                            hostFunctions = {},
                                                            sandboxRef,
                                                            className,
                                                            style,
                                                            iframeStyle,
                                                            developerMode = false,
                                                        }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const sandboxInstanceRef = useRef<Sandbox | null>(null);
    const [currentError, setCurrentError] = useState<SandboxError | null>(null);
    const [showCode, setShowCode] = useState(false);

    // Expose methods to parent via ref
    useImperativeHandle(sandboxRef, () => ({
        sendEvent: (eventName: string, data?: any) => {
            sandboxInstanceRef.current?.sendEvent(eventName, data);
        },
        callFunction: (functionName: string, args: any[], doIncludeTransfer = false, timeoutMs = 5000) => {
            return sandboxInstanceRef.current?.callFunction(functionName, args, doIncludeTransfer, timeoutMs)
                || Promise.reject(new Error('Sandbox not initialized'));
        }
    }), []);

    // Initialize sandbox on mount
    useEffect(() => {
        const sandbox = new Sandbox({
            code,
            contentType,
            allowNetwork,
            allowCookies,
            onError: (error) => {
                setCurrentError(error);
                onError?.(error);
            },
            onMessage,
            onReady: () => {
                setCurrentError(null);
            },
            hostFunctions,
            iframeStyle: iframeStyle as Partial<CSSStyleDeclaration>,
        });

        sandboxInstanceRef.current = sandbox;

        // Mount iframe to container
        const iframe = sandbox.getIframe();
        if (iframe && containerRef.current) {
            containerRef.current.appendChild(iframe);
        }

        return () => {
            sandbox.destroy();
        };
    }, [contentType, allowNetwork, allowCookies, onError, onMessage, hostFunctions, iframeStyle]);

    // Update code when it changes
    useEffect(() => {
        if (sandboxInstanceRef.current) {
            sandboxInstanceRef.current.updateCode(code);
        }
    }, [code]);

    // Update iframe visibility when showCode changes
    useEffect(() => {
        const iframe = sandboxInstanceRef.current?.getIframe();
        if (iframe) {
            iframe.style.display = showCode ? 'none' : 'block';
        }
    }, [showCode]);

    return (
        <div className={className}
             style={{position: 'relative', width: '100%', height: '100%', overflow: 'hidden', ...style}}>
            {developerMode && (
                <button
                    onClick={() => setShowCode(!showCode)}
                    style={{
                        position: 'absolute',
                        top: '8px',
                        right: '8px',
                        zIndex: 20,
                        padding: '6px 12px',
                        backgroundColor: showCode ? '#333' : '#fff',
                        color: showCode ? '#fff' : '#333',
                        border: '1px solid #ccc',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        fontFamily: 'system-ui, sans-serif',
                        fontWeight: 500,
                    }}
                >
                    {showCode ? 'Preview' : 'Code'}
                </button>
            )}
            {currentError && !showCode ? (
                <div
                    style={{
                        position: 'absolute',
                        inset: 0,
                        backgroundColor: '#fee',
                        border: '2px solid #c00',
                        borderRadius: '4px',
                        padding: '16px',
                        fontFamily: 'monospace',
                        fontSize: '14px',
                        color: '#c00',
                        overflow: 'auto',
                        zIndex: 10,
                    }}
                >
                    <div style={{fontWeight: 'bold', marginBottom: '8px'}}>
                        {currentError.type || 'Error'}{currentError.line ? ` at line ${currentError.line}` : ''}
                    </div>
                    <div style={{marginBottom: '8px'}}>{currentError.message}</div>
                    {currentError.stack && (
                        <pre style={{fontSize: '12px', opacity: 0.8, whiteSpace: 'pre-wrap'}}>
              {currentError.stack}
            </pre>
                    )}
                </div>
            ) : null}
            {showCode && developerMode ? (
                <pre
                    style={{
                        position: 'absolute',
                        inset: 0,
                        margin: 0,
                        padding: '48px 16px 16px 16px',
                        backgroundColor: '#1e1e1e',
                        color: '#d4d4d4',
                        fontFamily: 'Consolas, Monaco, "Courier New", monospace',
                        fontSize: '13px',
                        lineHeight: '1.5',
                        overflow: 'auto',
                        zIndex: 15,
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                    }}
                >
          {code}
        </pre>
            ) : null}
            <div ref={containerRef} style={{width: '100%', height: '100%'}}/>
        </div>
    );
};
