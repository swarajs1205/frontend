/**
 * Optimized Stock Card component with memoization
 */

import React, { memo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { StockPrice } from '../types/stock';

interface StockCardProps {
  stock: StockPrice;
  onPress?: () => void;
}

export const StockCard = memo<StockCardProps>(({ stock, onPress }) => {
  const isPositive = stock.change >= 0;
  const changeColor = isPositive ? '#00C853' : '#FF1744';

  return (
    <TouchableOpacity 
      style={styles.card} 
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <Text style={styles.symbol}>{stock.symbol}</Text>
        <Text style={styles.price}>${stock.price.toFixed(2)}</Text>
      </View>
      <View style={styles.footer}>
        <Text style={[styles.change, { color: changeColor }]}>
          {isPositive ? '+' : ''}{stock.change.toFixed(2)} ({isPositive ? '+' : ''}{stock.changePercent.toFixed(2)}%)
        </Text>
        <Text style={styles.volume}>Vol: {stock.volume.toLocaleString()}</Text>
      </View>
    </TouchableOpacity>
  );
}, (prevProps, nextProps) => {
  // Custom comparison for memoization
  return (
    prevProps.stock.symbol === nextProps.stock.symbol &&
    prevProps.stock.price === nextProps.stock.price &&
    prevProps.stock.change === nextProps.stock.change &&
    prevProps.stock.version === nextProps.stock.version
  );
});

StockCard.displayName = 'StockCard';

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginVertical: 6,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  symbol: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
  },
  price: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  change: {
    fontSize: 14,
    fontWeight: '600',
  },
  volume: {
    fontSize: 12,
    color: '#666',
  },
});

