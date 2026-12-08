import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export type StatusVariant = 'safe' | 'danger' | 'neutral' | 'warning';

export interface StatusCardProps {
  title: string;
  value: string;
  variant?: StatusVariant;
}

export function StatusCard({
  title,
  value,
  variant = 'neutral',
}: StatusCardProps) {
  const accentColor =
    variant === 'danger'
      ? '#DC2626'
      : variant === 'safe'
      ? '#059669'
      : variant === 'warning'
      ? '#D97706'
      : '#4B5563';

  return (
    <View style={[styles.card, { borderLeftColor: accentColor }]}>
      <Text style={styles.title}>{title}</Text>
      <Text style={[styles.value, { color: accentColor }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderLeftWidth: 4,
  },
  title: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
  },
  value: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
});