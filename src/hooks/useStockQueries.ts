/**
 * React Query hooks for stock data
 */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { stockApi } from '../api/stockApi';
import { StockPrice, StockHistory, OrderBook, Portfolio } from '../types/stock';

/**
 * Prefetch stock details
 */
export function usePrefetchStock(symbol: string) {
  const queryClient = useQueryClient();
  
  return () => {
    queryClient.prefetchQuery({
      queryKey: ['stock', symbol],
      queryFn: async () => {
        // Mock implementation - in real app, fetch from API
        return null;
      },
    });
    queryClient.prefetchQuery({
      queryKey: ['stockHistory', symbol],
      queryFn: () => stockApi.getStockHistory(symbol),
    });
  };
}

/**
 * Get stock history with query
 */
export function useStockHistory(symbol: string, days: number = 7) {
  return useQuery({
    queryKey: ['stockHistory', symbol, days],
    queryFn: () => stockApi.getStockHistory(symbol, days),
    staleTime: 1000 * 60 * 5, // 5 minutes
    enabled: !!symbol,
  });
}

/**
 * Get order book
 */
export function useOrderBook(symbol: string) {
  return useQuery({
    queryKey: ['orderBook', symbol],
    queryFn: () => stockApi.getOrderBook(symbol),
    staleTime: 0, // Always fetch fresh order book
    refetchInterval: 2000, // Refetch every 2 seconds
    enabled: !!symbol,
  });
}

/**
 * Get portfolio
 */
export function usePortfolio(userId: string = 'default') {
  return useQuery({
    queryKey: ['portfolio', userId],
    queryFn: () => stockApi.getPortfolio(userId),
    staleTime: 1000 * 30, // 30 seconds
  });
}

/**
 * Get stock from cache
 */
export function useStockFromCache(symbol: string): StockPrice | undefined {
  const queryClient = useQueryClient();
  return queryClient.getQueryData(['stock', symbol]);
}

