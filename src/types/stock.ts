/**
 * Stock data types (shared with backend)
 */

export interface StockPrice {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  timestamp: number;
  version: number; // For conflict resolution
}

export interface StockHistory {
  symbol: string;
  data: Array<{
    timestamp: number;
    price: number;
    volume: number;
  }>;
}

export interface OrderBookEntry {
  price: number;
  quantity: number;
}

export interface OrderBook {
  symbol: string;
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
  timestamp: number;
}

export interface Portfolio {
  userId: string;
  holdings: Array<{
    symbol: string;
    shares: number;
    avgPrice: number;
  }>;
  totalValue: number;
  cash: number;
}

export interface SSEStockUpdate {
  type: 'update' | 'initial' | 'connected' | 'error';
  data: StockPrice | StockPrice[] | { message: string };
  timestamp: number;
}

export type ConnectionState = 'connecting' | 'connected' | 'disconnected' | 'error';

