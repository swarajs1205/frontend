/**
 * Cross-platform SSE client for React Native and Web
 */

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

export interface SSEClientOptions {
  url: string;
  onMessage: (data: any) => void;
  onError: (error: Error) => void;
  onOpen?: () => void;
  onClose?: () => void;
}

export class SSEClient {
  private controller: AbortController | null = null;
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private isConnected = false;

  async connect(options: SSEClientOptions): Promise<void> {
    this.disconnect();

    const fullUrl = options.url.startsWith('http') 
      ? options.url 
      : `${API_BASE_URL}${options.url}`;

    this.controller = new AbortController();
    
    try {
      console.log('[SSE] Connecting to:', fullUrl);
      
      const response = await fetch(fullUrl, {
        method: 'GET',
        headers: {
          'Accept': 'text/event-stream',
          'Cache-Control': 'no-cache',
        },
        signal: this.controller.signal,
      }).catch((fetchError) => {
        // Handle network errors (backend not running, CORS, etc.)
        console.error('[SSE] Fetch error:', fetchError);
        throw new Error(`Network error: ${fetchError.message || 'Connection failed. Is the backend running?'}`);
      });

      if (!response.ok) {
        throw new Error(`SSE connection failed: ${response.status} ${response.statusText}`);
      }

      if (!response.body) {
        throw new Error('Response body is null - server may not support streaming');
      }

      this.isConnected = true;
      options.onOpen?.();
      console.log('[SSE] Connection opened');

      this.reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      // Read stream asynchronously
      (async () => {
        try {
          while (this.isConnected) {
            const { done, value } = await this.reader!.read();

            if (done) {
              console.log('[SSE] Stream ended');
              break;
            }

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6).trim();
                if (data) {
                  try {
                    const parsed = JSON.parse(data);
                    options.onMessage(parsed);
                  } catch (err) {
                    // Ignore parse errors for non-JSON messages (like heartbeats)
                    if (data !== '[DONE]' && !data.startsWith(':')) {
                      console.warn('[SSE] Failed to parse message:', data);
                    }
                  }
                }
              } else if (line.trim() === '') {
                  // Empty line - end of message
                  continue;
              } else if (line.startsWith(':')) {
                  // Comment/keepalive - ignore
                  continue;
              }
            }
          }
        } catch (readError) {
          console.error('[SSE] Read error:', readError);
          if (this.isConnected && readError instanceof Error && readError.name !== 'AbortError') {
            this.isConnected = false;
            options.onError(readError);
          }
        } finally {
          this.disconnect();
          options.onClose?.();
        }
      })();
    } catch (error) {
      console.error('[SSE] Connection error:', error);
      this.isConnected = false;
      if (error instanceof Error && error.name !== 'AbortError') {
        options.onError(error);
      }
      options.onClose?.();
    }
  }

  disconnect(): void {
    this.isConnected = false;
    
    if (this.reader) {
      this.reader.cancel().catch(() => {});
      this.reader = null;
    }

    if (this.controller) {
      this.controller.abort();
      this.controller = null;
    }
  }

  get connected(): boolean {
    return this.isConnected;
  }
}

// Fallback to native EventSource on web
export function createSSEClient(): SSEClient | typeof EventSource {
  if (typeof EventSource !== 'undefined') {
    return EventSource as any;
  }
  return new SSEClient();
}

