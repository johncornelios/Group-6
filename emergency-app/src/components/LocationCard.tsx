import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

export interface LocationCardProps {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  onFetchGPS: () => void;
  loadingGPS?: boolean;
  placeholder?: string;
}

export function LocationCard({
  label = 'Current Location / GPS Coordinates',
  value,
  onChangeText,
  onFetchGPS,
  loadingGPS = false,
  placeholder = 'Enter location or tap GPS',
}: LocationCardProps) {
  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.authorTag}>Mary Angel M. Amolato</Text>
      </View>

      <View style={styles.btnWrap}>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#9ca3af"
        />

        <TouchableOpacity
          style={styles.gpsBtn}
          onPress={onFetchGPS}
          disabled={loadingGPS}
          activeOpacity={0.8}
        >
          {loadingGPS ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text style={styles.gpsBtnText}>GPS</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
  },
  authorTag: {
    fontSize: 11,
    fontWeight: '600',
    color: '#00796b',
  },
  btnWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 10,
    backgroundColor: '#ffffff',
    fontSize: 14,
    color: '#111827',
  },
  gpsBtn: {
    backgroundColor: '#00796b',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gpsBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
});