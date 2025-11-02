/**
 * Live Order Book Screen with FlashList optimization
 */

import React, { useState, useMemo, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useOrderBook } from '../../src/hooks/useStockQueries';
import { OrderBookEntry } from '../../src/types/stock';
import { ConnectionStatus } from '../../src/components/ConnectionStatus';

interface OrderBookRowProps {
  item: OrderBookEntry;
  type: 'bid' | 'ask';
}

// Memoized order book row component
const OrderBookRow = React.memo<OrderBookRowProps>(({ item, type }) => {
  const isBid = type === 'bid';
  
  return (
    <View style={[styles.row, isBid ? styles.bidRow : styles.askRow]}>
      <Text style={[styles.price, isBid ? styles.bidPrice : styles.askPrice]}>
        {item.price.toFixed(2)}
      </Text>
      <Text style={styles.quantity}>{item.quantity.toLocaleString()}</Text>
    </View>
  );
}, (prevProps, nextProps) => {
  return (
    prevProps.item.price === nextProps.item.price &&
    prevProps.item.quantity === nextProps.item.quantity &&
    prevProps.type === nextProps.type
  );
});

OrderBookRow.displayName = 'OrderBookRow';

export default function OrderBookScreen() {
  const [symbol, setSymbol] = useState('AAPL');
  const { data: orderBook, isLoading, isError } = useOrderBook(symbol);

  // Combine and sort bids/asks for display
  const sortedData = useMemo(() => {
    if (!orderBook) return { bids: [], asks: [] };

    const bids = [...orderBook.bids].sort((a, b) => b.price - a.price);
    const asks = [...orderBook.asks].sort((a, b) => a.price - b.price);

    return { bids, asks };
  }, [orderBook]);

  // Render bid/ask item
  const renderBidItem = useCallback(
    ({ item }: { item: OrderBookEntry }) => <OrderBookRow item={item} type="bid" />,
    []
  );

  const renderAskItem = useCallback(
    ({ item }: { item: OrderBookEntry }) => <OrderBookRow item={item} type="ask" />,
    []
  );

  const keyExtractor = useCallback(
    (item: OrderBookEntry, index: number) => `${item.price}-${index}`,
    []
  );

  const getItemType = useCallback((item: OrderBookEntry) => {
    return 'bid'; // Simplified for FlashList
  }, []);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Order Book</Text>
        <ConnectionStatus state="connected" />
      </View>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={symbol}
          onChangeText={setSymbol}
          placeholder="Enter symbol (e.g., AAPL)"
          placeholderTextColor="#999"
          autoCapitalize="characters"
        />
      </View>

      {isLoading ? (
        <View style={styles.centerContainer}>
          <Text style={styles.loadingText}>Loading order book...</Text>
        </View>
      ) : isError || !orderBook ? (
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>Failed to load order book</Text>
        </View>
      ) : (
        <View style={styles.orderBookContainer}>
          {/* Bids Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Bids</Text>
            <View style={styles.tableHeader}>
              <Text style={styles.headerText}>Price</Text>
              <Text style={styles.headerText}>Quantity</Text>
            </View>
            <FlashList
              data={sortedData.bids}
              renderItem={renderBidItem}
              keyExtractor={keyExtractor}
              estimatedItemSize={40}
              showsVerticalScrollIndicator={false}
            />
          </View>

          {/* Asks Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Asks</Text>
            <View style={styles.tableHeader}>
              <Text style={styles.headerText}>Price</Text>
              <Text style={styles.headerText}>Quantity</Text>
            </View>
            <FlashList
              data={sortedData.asks}
              renderItem={renderAskItem}
              keyExtractor={keyExtractor}
              estimatedItemSize={40}
              showsVerticalScrollIndicator={false}
            />
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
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
  inputContainer: {
    padding: 16,
    backgroundColor: '#fff',
  },
  input: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  orderBookContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  section: {
    flex: 1,
    backgroundColor: '#fff',
    marginHorizontal: 4,
    borderRadius: 8,
    padding: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    textAlign: 'center',
  },
  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  bidRow: {
    backgroundColor: '#E8F5E9',
  },
  askRow: {
    backgroundColor: '#FFEBEE',
  },
  price: {
    fontSize: 14,
    fontWeight: '600',
  },
  bidPrice: {
    color: '#00C853',
  },
  askPrice: {
    color: '#FF1744',
  },
  quantity: {
    fontSize: 14,
    color: '#666',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
  errorText: {
    fontSize: 16,
    color: '#FF1744',
  },
});

