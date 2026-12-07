import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { formatCoordinates, LocationData } from '../utils/emergencyHelpers';

interface LocationCardProps {
  location: LocationData;
  onRefresh: () => void;
}

export function LocationCard({ location, onRefresh }: LocationCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.title}>Current Location</Text>
        <TouchableOpacity onPress={onRefresh} style={styles.btn}>
          <Text style={styles.btnText}>Refresh GPS</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.label}>{location.label}</Text>
      <Text style={styles.coords}>
        {formatCoordinates(location.latitude, location.longitude)}
        {location.isFallback ? ' • Fallback Mode' : ' • Live GPS'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderRadius: 10, padding: 14, marginBottom: 12, elevation: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 16, fontWeight: '700', color: '#111827' },
  btn: { backgroundColor: '#1D4ED8', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  btnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  label: { fontSize: 14, color: '#1F2937', marginTop: 8 },
  coords: { fontSize: 12, color: '#6B7280', marginTop: 4 },
});