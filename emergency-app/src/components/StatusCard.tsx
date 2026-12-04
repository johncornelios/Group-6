import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

type StatusCardProps = {
  title: string;
  value: string;
  subtitle?: string;
  variant?: 'danger' | 'safe' | 'neutral';
};

export function StatusCard({
  title,
  value,
  subtitle,
  variant = 'neutral',
}: StatusCardProps) {
  return (
    <View
      style={[
        styles.card,
        variant === 'danger' && styles.danger,
        variant === 'safe' && styles.safe,
      ]}
    >
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.value}>{value}</Text>
      {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 155,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  danger: { backgroundColor: '#fef2f2', borderColor: '#fca5a5' },
  safe: { backgroundColor: '#f0fdf4', borderColor: '#86efac' },
  title: { fontSize: 12, color: '#6b7280', fontWeight: '600' },
  value: { fontSize: 16, fontWeight: '800', color: '#111827', marginTop: 4 },
  subtitle: { fontSize: 11, color: '#6b7280', marginTop: 2 },
});