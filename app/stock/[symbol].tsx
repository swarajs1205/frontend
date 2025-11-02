/**
 * Stock Details Screen with live chart and historical data
 */

import React, { useMemo, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { LineChart } from 'react-native-chart-kit';
import { useQueryClient } from '@tanstack/react-query';
import { useStockHistory, usePrefetchStock } from '../../src/hooks/useStockQueries';
import { useStockSSE } from '../../src/hooks/useStockSSE';
import { StockPrice } from '../../src/types/stock';
import { ConnectionStatus } from '../../src/components/ConnectionStatus';

export default function StockDetailScreen() {
  const { symbol } = useLocalSearchParams<{ symbol: string }>();
  const queryClient = useQueryClient();
  const prefetchStock = usePrefetchStock(symbol || '');

  // Get current stock data from cache
  const stock = useMemo(() => {
    return queryClient.getQueryData<StockPrice>(['stock', symbol]);
  }, [symbol, queryClient]);

  // SSE for real-time updates
  const { connectionState } = useStockSSE({
    symbols: symbol ? [symbol] : [],
    enabled: !!symbol,
  });

  // Historical data
  const { data: history, isLoading: isLoadingHistory } = useStockHistory(
    symbol || '',
    7
  );

  // Prepare chart data
  const chartData = useMemo(() => {
    if (!history || !history.data.length) {
      return {
        labels: [],
        datasets: [{ data: [] }],
      };
    }

    // Take last 24 data points for chart
    const recentData = history.data.slice(-24);
    const labels = recentData.map((_, index) => {
      if (index % 6 === 0) {
        const date = new Date(recentData[index].timestamp);
        return `${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`;
      }
      return '';
    });

    return {
      labels,
      datasets: [
        {
          data: recentData.map(d => d.price),
          color: (opacity = 1) => `rgba(0, 200, 83, ${opacity})`,
          strokeWidth: 2,
        },
      ],
    };
  }, [history]);

  const isPositive = stock ? stock.change >= 0 : false;
  const changeColor = isPositive ? '#00C853' : '#FF1744';

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.headerRight}>
          <ConnectionStatus state={connectionState} />
        </View>
      </View>

      {/* Stock Info */}
      {stock && (
        <View style={styles.stockInfo}>
          <Text style={styles.symbol}>{stock.symbol}</Text>
          <Text style={styles.price}>${stock.price.toFixed(2)}</Text>
          <View style={styles.changeContainer}>
            <Text style={[styles.change, { color: changeColor }]}>
              {isPositive ? '+' : ''}{stock.change.toFixed(2)} ({isPositive ? '+' : ''}{stock.changePercent.toFixed(2)}%)
            </Text>
          </View>
          <View style={styles.stats}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Volume</Text>
              <Text style={styles.statValue}>{stock.volume.toLocaleString()}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Last Update</Text>
              <Text style={styles.statValue}>
                {new Date(stock.timestamp).toLocaleTimeString()}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Chart */}
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>7-Day Price History</Text>
        {isLoadingHistory ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#00C853" />
          </View>
        ) : chartData.datasets[0].data.length > 0 ? (
          <LineChart
            data={chartData}
            width={350}
            height={220}
            chartConfig={{
              backgroundColor: '#fff',
              backgroundGradientFrom: '#fff',
              backgroundGradientTo: '#fff',
              decimalPlaces: 2,
              color: (opacity = 1) => `rgba(0, 200, 83, ${opacity})`,
              labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
              style: {
                borderRadius: 16,
              },
              propsForDots: {
                r: '4',
                strokeWidth: '2',
                stroke: '#00C853',
              },
            }}
            bezier
            style={styles.chart}
          />
        ) : (
          <View style={styles.centerContainer}>
            <Text style={styles.noDataText}>No historical data available</Text>
          </View>
        )}
      </View>

      {/* Additional Info */}
      <View style={styles.infoSection}>
        <Text style={styles.sectionTitle}>About</Text>
        <Text style={styles.infoText}>
          Real-time stock price data with live updates via Server-Sent Events (SSE).
          Historical data is fetched from the REST API and cached using React Query.
        </Text>
      </View>
    </ScrollView>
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
  backButton: {
    fontSize: 16,
    color: '#00C853',
    fontWeight: '600',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stockInfo: {
    backgroundColor: '#fff',
    padding: 20,
    marginVertical: 8,
  },
  symbol: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  price: {
    fontSize: 32,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  changeContainer: {
    marginBottom: 16,
  },
  change: {
    fontSize: 18,
    fontWeight: '600',
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  chartContainer: {
    backgroundColor: '#fff',
    padding: 16,
    marginVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  centerContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noDataText: {
    fontSize: 14,
    color: '#999',
  },
  infoSection: {
    backgroundColor: '#fff',
    padding: 16,
    marginVertical: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
});

