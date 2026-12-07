import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SensorReading } from '../utils/emergencyHelpers';

interface StatusCardProps {
  status: 'SAFE' | 'STANDBY' | 'EMERGENCY';
  userName: string;
  bloodType: string;
  sensorReading: SensorReading;
  sensorAvailable: boolean;
}

export function StatusCard({
  status,
  userName,
  bloodType,
  sensorReading,
  sensorAvailable,
}: StatusCardProps) {
  const bannerColor =
    status === 'EMERGENCY' ? '#C62828' : status === 'STANDBY' ? '#EF6C00' : '#2E7D32';

  return (
    <View style={[styles.card, { borderLeftColor: bannerColor }]}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Emergency Status</Text>
        <Text style={[styles.badge, { backgroundColor: bannerColor }]}>{status}</Text>
      </View>

      <Text style={styles.meta}>
        Responder Profile: {userName} ({bloodType})
      </Text>

      {sensorAvailable ? (
        <Text style={styles.meta}>
          Accelerometer Magnitude: {sensorReading.magnitude.toFixed(2)}g{' '}
          {sensorReading.motionAlert ? '⚠️ High Motion Detected' : '(Normal)'}
        </Text>
      ) : (
        <Text style={styles.meta}>Accelerometer unavailable on device</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    borderLeftWidth: 6,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  title: { fontSize: 16, fontWeight: '700', color: '#111827' },
  badge: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    overflow: 'hidden',
  },
  meta: { fontSize: 13, color: '#374151', marginTop: 4 },
});