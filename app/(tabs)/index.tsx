/**
 * Watchlist Screen - Real-time stock updates with SSE
 */

import React, { useMemo, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  RefreshControl,
  FlatList,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useWatchlistStore } from '../../src/store/watchlistStore';
import { useStockSSE } from '../../src/hooks/useStockSSE';
import { StockCard } from '../../src/components/StockCard';
import { ConnectionStatus } from '../../src/components/ConnectionStatus';
import { StockPrice } from '../../src/types/stock';
import { router } from 'expo-router';

export default function WatchlistScreen() {
  const { symbols, addSymbol, removeSymbol } = useWatchlistStore();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = React.useState(false);

  // SSE hook for real-time updates
  const { connectionState, lastUpdate, reconnect } = useStockSSE({
    symbols,
    enabled: symbols.length > 0,
    onError: (error) => {
      console.error('SSE Error:', error);
      Alert.alert('Connection Error', 'Failed to connect to live updates. Tap to retry.', [
        { text: 'Retry', onPress: reconnect },
        { text: 'Cancel', style: 'cancel' },
      ]);
    },
  });

  // Get stocks from React Query cache
  const stocks = useMemo(() => {
    return symbols
      .map(symbol => {
        const stock = queryClient.getQueryData<StockPrice>(['stock', symbol]);
        if (!stock) {
          // Fallback to a default stock if not in cache
          return {
            symbol,
            price: 0,
            change: 0,
            changePercent: 0,
            volume: 0,
            timestamp: Date.now(),
            version: 0,
          } as StockPrice;
        }
        return stock;
      })
      .filter(Boolean);
  }, [symbols, queryClient, lastUpdate]);

  // Pull to refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    // Invalidate all stock queries to force refetch
    await queryClient.invalidateQueries({ queryKey: ['stock'] });
    setRefreshing(false);
  }, [queryClient]);

  // Navigate to stock details
  const handleStockPress = useCallback((symbol: string) => {
    router.push(`/stock/${symbol}`);
  }, []);

  // Render stock item
  const renderStockItem = useCallback(
    ({ item }: { item: StockPrice }) => (
      <StockCard
        stock={item}
        onPress={() => handleStockPress(item.symbol)}
      />
    ),
    [handleStockPress]
  );

  // Key extractor
  const keyExtractor = useCallback((item: StockPrice) => item.symbol, []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Watchlist</Text>
        <TouchableOpacity onPress={reconnect}>
          <ConnectionStatus state={connectionState} />
        </TouchableOpacity>
      </View>

      {stocks.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No stocks in watchlist</Text>
          <Text style={styles.emptySubtext}>
            Add stocks to see real-time updates
          </Text>
        </View>
      ) : (
        <FlatList
          data={stocks}
          renderItem={renderStockItem}
          keyExtractor={keyExtractor}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#333',
  },
  listContent: {
    paddingVertical: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
});
