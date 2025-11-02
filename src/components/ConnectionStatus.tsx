/**
 * Connection status indicator component
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ConnectionState } from '../types/stock';

interface ConnectionStatusProps {
  state: ConnectionState;
}

export function ConnectionStatus({ state }: ConnectionStatusProps) {
  const getStatusColor = () => {
    switch (state) {
      case 'connected':
        return '#00C853';
      case 'connecting':
        return '#FFA726';
      case 'error':
        return '#FF1744';
      default:
        return '#9E9E9E';
    }
  };

  const getStatusText = () => {
    switch (state) {
      case 'connected':
        return '● Live';
      case 'connecting':
        return '○ Connecting...';
      case 'error':
        return '● Error';
      default:
        return '○ Disconnected';
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.indicator, { backgroundColor: getStatusColor() }]} />
      <Text style={styles.text}>{getStatusText()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#f5f5f5',
    borderRadius: 16,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  text: {
    fontSize: 12,
    fontWeight: '500',
    color: '#333',
  },
});

