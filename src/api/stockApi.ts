/**
 * Stock API service functions
 */

import { apiClient } from './client';
import { StockHistory, OrderBook, Portfolio } from '../types/stock';

export const stockApi = {
  /**
   * Get stock history
   */
  getStockHistory: async (symbol: string, days: number = 7): Promise<StockHistory> => {
    const response = await apiClient.get(`/stocks/${symbol}/history`, {
      params: { days },
    });
    return response.data;
  },

  /**
   * Get order book for a stock
   */
  getOrderBook: async (symbol: string): Promise<OrderBook> => {
    const response = await apiClient.get(`/stocks/${symbol}/orderbook`);
    return response.data;
  },

  /**
   * Get portfolio
   */
  getPortfolio: async (userId: string = 'default'): Promise<Portfolio> => {
    const response = await apiClient.get('/portfolio', {
      params: { userId },
    });
    return response.data;
  },

  /**
   * Health check
   */
  healthCheck: async (): Promise<{ status: string; timestamp: number; marketOpen: boolean }> => {
    const response = await apiClient.get('/health');
    return response.data;
  },
};

