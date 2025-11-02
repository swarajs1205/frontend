/**
 * Custom hook for Server-Sent Events (SSE) stock updates
 * Handles connection, reconnection, and React Query cache updates
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { StockPrice, ConnectionState, SSEStockUpdate } from '../types/stock';
import { SSEClient } from '../services/sseClient';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

interface UseStockSSEOptions {
  symbols: string[];
  enabled?: boolean;
  onError?: (error: Error) => void;
}

interface UseStockSSEReturn {
  connectionState: ConnectionState;
  lastUpdate: StockPrice[] | null;
  error: Error | null;
  reconnect: () => void;
}

const MAX_RECONNECT_ATTEMPTS = 10;
const INITIAL_RECONNECT_DELAY = 1000;
const MAX_RECONNECT_DELAY = 30000;
const IS_WEB = typeof EventSource !== 'undefined';

/**
 * Exponential backoff calculator
 */
function getReconnectDelay(attempt: number): number {
  const delay = INITIAL_RECONNECT_DELAY * Math.pow(2, attempt);
  return Math.min(delay, MAX_RECONNECT_DELAY);
}

export function useStockSSE({ 
  symbols, 
  enabled = true,
  onError,
}: UseStockSSEOptions): UseStockSSEReturn {
  const queryClient = useQueryClient();
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [lastUpdate, setLastUpdate] = useState<StockPrice[] | null>(null);
  const [error, setError] = useState<Error | null>(null);

  const sseClientRef = useRef<SSEClient | EventSource | null>(null);
  const reconnectAttemptRef = useRef(0);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isMountedRef = useRef(true);

  /**
   * Update React Query cache with new stock data
   */
  const updateQueryCache = useCallback((stocks: StockPrice[]) => {
    stocks.forEach((stock) => {
      // Update individual stock cache
      queryClient.setQueryData(['stock', stock.symbol], stock);
      
      // Update stocks list cache
      queryClient.setQueriesData({ queryKey: ['stocks'] }, (oldData: StockPrice[] | undefined) => {
        if (!oldData) return [stock];
        const index = oldData.findIndex(s => s.symbol === stock.symbol);
        if (index >= 0) {
          const updated = [...oldData];
          updated[index] = stock;
          return updated;
        }
        return [...oldData, stock];
      });

      // Invalidate related queries to trigger refetch if needed
      queryClient.invalidateQueries({ 
        queryKey: ['stock', stock.symbol],
        exact: false,
      });
    });
  }, [queryClient]);

  /**
   * Clean up connection
   */
  const cleanup = useCallback(() => {
    if (sseClientRef.current) {
      if (IS_WEB && sseClientRef.current instanceof EventSource) {
        sseClientRef.current.close();
      } else if (sseClientRef.current instanceof SSEClient) {
        sseClientRef.current.disconnect();
      }
      sseClientRef.current = null;
    }
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
  }, []);

  /**
   * Connect to SSE endpoint
   */
  const connect = useCallback(() => {
    if (!enabled || symbols.length === 0) {
      return;
    }

    cleanup();

    if (!isMountedRef.current) {
      return;
    }

    setConnectionState('connecting');
    setError(null);

    try {
      const symbolsParam = symbols.join(',');
      const url = `${API_BASE_URL}/stream/stocks?symbols=${symbolsParam}`;
      
      if (IS_WEB) {
        // Use native EventSource on web
        const eventSource = new EventSource(url);
        sseClientRef.current = eventSource as any;

        eventSource.onopen = () => {
          if (!isMountedRef.current) {
            eventSource.close();
            return;
          }
          
          setConnectionState('connected');
          reconnectAttemptRef.current = 0;
        };

        eventSource.onmessage = (event) => {
          if (!isMountedRef.current) {
            return;
          }

          try {
            const update: SSEStockUpdate = JSON.parse(event.data);
            
            if (update.type === 'initial' || update.type === 'update') {
              const stocks = Array.isArray(update.data) 
                ? update.data 
                : [update.data as StockPrice];
              
              setLastUpdate(stocks);
              updateQueryCache(stocks);
            } else if (update.type === 'connected') {
              setConnectionState('connected');
            }
          } catch (err) {
            console.error('Error parsing SSE message:', err);
          }
        };

        eventSource.onerror = () => {
          if (!isMountedRef.current) {
            return;
          }

          if (!eventSource || eventSource.readyState === EventSource.CLOSED) {
            setConnectionState('disconnected');
            
            if (reconnectAttemptRef.current < MAX_RECONNECT_ATTEMPTS) {
              const delay = getReconnectDelay(reconnectAttemptRef.current);
              reconnectAttemptRef.current++;
              
              reconnectTimeoutRef.current = setTimeout(() => {
                if (isMountedRef.current) {
                  connect();
                }
              }, delay);
            } else {
              const error = new Error('Max reconnect attempts reached');
              setError(error);
              setConnectionState('error');
              if (onError) {
                onError(error);
              }
            }
          } else {
            setConnectionState('error');
            const error = new Error('SSE connection error');
            setError(error);
            if (onError) {
              onError(error);
            }
          }
        };
      } else {
        // Use custom SSEClient for React Native
        const client = new SSEClient();
        sseClientRef.current = client;

        client.connect({
          url,
          onOpen: () => {
            if (!isMountedRef.current) {
              client.disconnect();
              return;
            }
            setConnectionState('connected');
            reconnectAttemptRef.current = 0;
          },
          onMessage: (update: SSEStockUpdate) => {
            if (!isMountedRef.current) {
              return;
            }

            if (update.type === 'initial' || update.type === 'update') {
              const stocks = Array.isArray(update.data) 
                ? update.data 
                : [update.data as StockPrice];
              
              setLastUpdate(stocks);
              updateQueryCache(stocks);
            } else if (update.type === 'connected') {
              setConnectionState('connected');
            }
          },
          onError: (err) => {
            if (!isMountedRef.current) {
              return;
            }

            setConnectionState('disconnected');
            
            if (reconnectAttemptRef.current < MAX_RECONNECT_ATTEMPTS) {
              const delay = getReconnectDelay(reconnectAttemptRef.current);
              reconnectAttemptRef.current++;
              
              reconnectTimeoutRef.current = setTimeout(() => {
                if (isMountedRef.current) {
                  connect();
                }
              }, delay);
            } else {
              setError(err);
              setConnectionState('error');
              if (onError) {
                onError(err);
              }
            }
          },
          onClose: () => {
            if (!isMountedRef.current) {
              return;
            }
            setConnectionState('disconnected');
          },
        });
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to create SSE connection');
      setError(error);
      setConnectionState('error');
      if (onError) {
        onError(error);
      }
    }
  }, [symbols, enabled, cleanup, updateQueryCache, onError]);

  /**
   * Manual reconnect function
   */
  const reconnect = useCallback(() => {
    reconnectAttemptRef.current = 0;
    connect();
  }, [connect]);

  /**
   * Initialize connection on mount
   */
  useEffect(() => {
    isMountedRef.current = true;
    
    if (enabled && symbols.length > 0) {
      connect();
    }

    return () => {
      isMountedRef.current = false;
      cleanup();
    };
  }, [enabled, symbols.join(','), connect, cleanup]);

  return {
    connectionState,
    lastUpdate,
    error,
    reconnect,
  };
}

