interface SandboxTemplateOptions {
  code: string;
  contentType: 'javascript' | 'html';
  allowNetwork: boolean;
  allowCookies: boolean;
  customCSP?: string;
}

/**
 * Injects security features into user-provided HTML
 * Adds CSP, error handlers, and message bridge while preserving HTML structure
 */
function injectSecurityIntoHTML(
  html: string,
  allowNetwork: boolean,
  allowCookies: boolean,
  customCSP?: string
): string {
  // Warn if both custom CSP and allow flags are provided
  if (customCSP && (allowNetwork || allowCookies)) {
    console.warn('[micro-ai-sandbox] Custom CSP provided - allowNetwork and allowCookies options will be ignored');
  }

  // Build CSP policy - use custom if provided, otherwise build from options
  const csp = customCSP || [
    "default-src 'none'",
    "script-src 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net https:",
    "style-src 'unsafe-inline' https://cdn.jsdelivr.net https:",
    allowNetwork ? "connect-src *" : "connect-src 'none'",
    "img-src * data: blob:",
    "font-src *",
  ].join('; ');

  // Security injection script
  const securityScript = `
<script>
  (function() {
    ${!allowCookies ? `
    // Block cookie access
    Object.defineProperty(document, 'cookie', {
      get: function() { return ''; },
      set: function() { return true; },
    });
    ` : ''}

    // Two-way bridge: Allow sandbox code to emit events back to parent
    window.emit = function(eventName, data) {
      window.parent.postMessage({
        type: 'emit',
        payload: { event: eventName, data: data }
      }, '*');
    };

    // Host function calls: Allow sandbox to call functions on the host
    window.host = new Proxy({}, {
      get: function(target, prop) {
        return function(...args) {
          return new Promise(function(resolve, reject) {
            const callId = 'call-' + Date.now() + '-' + Math.random();

            // Store callback
            const handleResponse = function(event) {
              if (event.data.type === 'host-function-response' && event.data.callId === callId) {
                window.removeEventListener('message', handleResponse);
                if (event.data.success) {
                  resolve(event.data.result);
                } else {
                  reject(new Error(event.data.error));
                }
              }
            };

            window.addEventListener('message', handleResponse);

            // Send request to host
            window.parent.postMessage({
              type: 'call-host-function',
              payload: { functionName: prop, args: args, callId: callId }
            }, '*');

            // Timeout after 5 seconds
            setTimeout(function() {
              window.removeEventListener('message', handleResponse);
              reject(new Error('Host function call timed out'));
            }, 5000);
          });
        };
      }
    });

    // Listen for events from host
    window.addEventListener('message', function(event) {
      if (event.data.type === 'host-event') {
        const customEvent = new CustomEvent(event.data.payload.eventName, {
          detail: event.data.payload.data
        });
        window.dispatchEvent(customEvent);
      } else if (event.data.type === 'call-sandbox-function') {
        // Host wants to call a function in the sandbox
        const { functionName, args, callId, doIncludeTransfer } = event.data.payload;
        try {
          if (typeof window[functionName] === 'function') {
            const result = window[functionName].apply(null, args);
                                   
            // Handle both sync and async functions
            Promise.resolve(result).then(function(res) {
              // Always send result at top level to enable transfer
              window.parent.postMessage({
                type: 'host-function-response',
                callId: callId,
                success: true,
                result: res
              }, '*', doIncludeTransfer ? [res] : []);
            }).catch(function(err) {
              window.parent.postMessage({
                type: 'host-function-response',
                callId: callId,
                success: false,
                error: err.message || String(err)
              }, '*');
            });
          } else {
            window.parent.postMessage({
              type: 'host-function-response',
              callId: callId,
              success: false,
              error: 'Function "' + functionName + '" not found in sandbox'
            }, '*');
          }
        } catch (err) {
          window.parent.postMessage({
            type: 'host-function-response',
            callId: callId,
            success: false,
            error: err.message || String(err)
          }, '*');
        }
      }
    });

    // Error handler - catch and report all errors
    window.onerror = function(message, source, line, column, error) {
      window.parent.postMessage({
        type: 'error',
        payload: {
          message: String(message),
          line: line,
          column: column,
          stack: error ? error.stack : undefined,
          type: error ? error.name : 'Error'
        }
      }, '*');
      return true;
    };

    // Catch unhandled promise rejections
    window.addEventListener('unhandledrejection', function(event) {
      window.parent.postMessage({
        type: 'error',
        payload: {
          message: event.reason ? String(event.reason) : 'Unhandled Promise Rejection',
          type: 'UnhandledRejection',
          stack: event.reason && event.reason.stack ? event.reason.stack : undefined
        }
      }, '*');
    });

    // Signal that sandbox is ready
    window.parent.postMessage({ type: 'ready' }, '*');
  })();
</script>
`;

  // Inject CSP meta tag and security script into HTML
  let modifiedHTML = html;

  // Check if HTML has a <head> tag
  const headMatch = modifiedHTML.match(/<head[^>]*>/i);
  if (headMatch) {
    // Insert CSP meta tag right after <head>
    const headEndIndex = headMatch.index! + headMatch[0].length;
    modifiedHTML =
      modifiedHTML.slice(0, headEndIndex) +
      `\n  <meta http-equiv="Content-Security-Policy" content="${csp}">` +
      modifiedHTML.slice(headEndIndex);
  } else {
    // No <head> tag, wrap content with full HTML structure
    modifiedHTML = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="${csp}">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body>
${modifiedHTML}
</body>
</html>`;
  }

  // Inject security script at the beginning of <body> or before </html>
  const bodyMatch = modifiedHTML.match(/<body[^>]*>/i);
  if (bodyMatch) {
    const bodyEndIndex = bodyMatch.index! + bodyMatch[0].length;
    modifiedHTML =
      modifiedHTML.slice(0, bodyEndIndex) +
      securityScript +
      modifiedHTML.slice(bodyEndIndex);
  } else {
    // No <body> tag, insert before </html> or at the end
    const htmlCloseMatch = modifiedHTML.match(/<\/html>/i);
    if (htmlCloseMatch) {
      modifiedHTML =
        modifiedHTML.slice(0, htmlCloseMatch.index!) +
        securityScript +
        modifiedHTML.slice(htmlCloseMatch.index!);
    } else {
      modifiedHTML += securityScript;
    }
  }

  return modifiedHTML;
}

export function createSandboxHTML(options: SandboxTemplateOptions): string {
  const { code, contentType, allowNetwork, allowCookies, customCSP } = options;

  // If HTML content is provided, inject security features and return
  if (contentType === 'html') {
    return injectSecurityIntoHTML(code, allowNetwork, allowCookies, customCSP);
  }

  // Warn if both custom CSP and allow flags are provided
  if (customCSP && (allowNetwork || allowCookies)) {
    console.warn('[micro-ai-sandbox] Custom CSP provided - allowNetwork and allowCookies options will be ignored');
  }

  // Build CSP policy for JavaScript mode - use custom if provided
  const csp = customCSP || [
    "default-src 'none'",
    "script-src 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net",
    "style-src 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com",
    allowNetwork ? "connect-src *" : "connect-src 'none'",
    "img-src * data: blob:",
    "font-src *",
  ].join('; ');

  // Cookie blocking script
  const cookieBlocker = !allowCookies
    ? `
    // Block cookie access
    Object.defineProperty(document, 'cookie', {
      get: function() { return ''; },
      set: function() { return true; },
    });
    `
    : '';

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="${csp}">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <!-- Google Fonts -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Roboto:wght@400;500;700;900&display=swap" rel="stylesheet">
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Inter', sans-serif;
    }
  </style>
</head>
<body>
  <script>
    (function() {
      ${cookieBlocker}

      // Two-way bridge: Allow sandbox code to emit events back to parent
      window.emit = function(eventName, data) {
        window.parent.postMessage({
          type: 'emit',
          payload: { event: eventName, data: data }
        }, '*');
      };

      // Host function calls: Allow sandbox to call functions on the host
      window.host = new Proxy({}, {
        get: function(target, prop) {
          return function(...args) {
            return new Promise(function(resolve, reject) {
              const callId = 'call-' + Date.now() + '-' + Math.random();

              // Store callback
              const handleResponse = function(event) {
                if (event.data.type === 'host-function-response' && event.data.callId === callId) {
                  window.removeEventListener('message', handleResponse);
                  if (event.data.success) {
                    resolve(event.data.result);
                  } else {
                    reject(new Error(event.data.error));
                  }
                }
              };

              window.addEventListener('message', handleResponse);

              // Send request to host
              window.parent.postMessage({
                type: 'call-host-function',
                payload: { functionName: prop, args: args, callId: callId }
              }, '*');

              // Timeout after 5 seconds
              setTimeout(function() {
                window.removeEventListener('message', handleResponse);
                reject(new Error('Host function call timed out'));
              }, 5000);
            });
          };
        }
      });

      // Error handler - catch and report all errors
      window.onerror = function(message, source, line, column, error) {
        window.parent.postMessage({
          type: 'error',
          payload: {
            message: String(message),
            line: line,
            column: column,
            stack: error ? error.stack : undefined,
            type: error ? error.name : 'Error'
          }
        }, '*');
        return true; // Prevent default error handling
      };

      // Catch unhandled promise rejections
      window.addEventListener('unhandledrejection', function(event) {
        window.parent.postMessage({
          type: 'error',
          payload: {
            message: event.reason ? String(event.reason) : 'Unhandled Promise Rejection',
            type: 'UnhandledRejection',
            stack: event.reason && event.reason.stack ? event.reason.stack : undefined
          }
        }, '*');
      });

      // Listen for events from host
      window.addEventListener('message', function(event) {
        if (event.data.type === 'host-event') {
          const customEvent = new CustomEvent(event.data.payload.eventName, {
            detail: event.data.payload.data
          });
          window.dispatchEvent(customEvent);
        } else if (event.data.type === 'call-sandbox-function') {
          // Host wants to call a function in the sandbox
          const { functionName, args, callId, doIncludeTransfer } = event.data.payload;
          try {
            if (typeof window[functionName] === 'function') {
              const result = window[functionName].apply(null, args);

              // Handle both sync and async functions
              Promise.resolve(result).then(function(res) {
                // Always send result at top level to enable transfer
                window.parent.postMessage({
                  type: 'host-function-response',
                  callId: callId,
                  success: true,
                  result: res
                }, '*', doIncludeTransfer ? [res] : []);
              }).catch(function(err) {
                window.parent.postMessage({
                  type: 'host-function-response',
                  callId: callId,
                  success: false,
                  error: err.message || String(err)
                }, '*');
              });
            } else {
              window.parent.postMessage({
                type: 'host-function-response',
                callId: callId,
                success: false,
                error: 'Function "' + functionName + '" not found in sandbox'
              }, '*');
            }
          } catch (err) {
            window.parent.postMessage({
              type: 'host-function-response',
              callId: callId,
              success: false,
              error: err.message || String(err)
            }, '*');
          }
        }
      });

      // Signal that sandbox is ready
      window.parent.postMessage({ type: 'ready' }, '*');

      // Execute user code (wrapped in async function to support async/await)
      (async function() {
        try {
          ${code}
        } catch (err) {
          window.parent.postMessage({
            type: 'error',
            payload: {
              message: err.message,
              type: err.name,
              stack: err.stack
            }
          }, '*');
        }
      })().catch(function(err) {
        // Catch any unhandled promise rejections from user code
        window.parent.postMessage({
          type: 'error',
          payload: {
            message: err.message || String(err),
            type: err.name || 'AsyncError',
            stack: err.stack
          }
        }, '*');
      });
    })();
  </script>
</body>
</html>`;
}
