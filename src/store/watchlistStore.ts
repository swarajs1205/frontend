/**
 * Zustand store for watchlist management
 */

import { create } from 'zustand';

interface WatchlistState {
  symbols: string[];
  addSymbol: (symbol: string) => void;
  removeSymbol: (symbol: string) => void;
  setSymbols: (symbols: string[]) => void;
}

export const useWatchlistStore = create<WatchlistState>((set) => ({
  symbols: ['AAPL', 'GOOGL', 'MSFT', 'AMZN'],
  addSymbol: (symbol) => set((state) => ({
    symbols: state.symbols.includes(symbol) 
      ? state.symbols 
      : [...state.symbols, symbol.toUpperCase()],
  })),
  removeSymbol: (symbol) => set((state) => ({
    symbols: state.symbols.filter(s => s !== symbol.toUpperCase()),
  })),
  setSymbols: (symbols) => set({ symbols: symbols.map(s => s.toUpperCase()) }),
}));

