import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';

export interface LocationCardProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  onFetchGPS: () => void | Promise<void>;
  loadingGPS?: boolean;
}

export function LocationCard({
  label,
  value,
  onChangeText,
  onFetchGPS,
  loadingGPS = false,
}: LocationCardProps) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <TouchableOpacity
          style={styles.gpsBtn}
          onPress={() => void onFetchGPS()}
          disabled={loadingGPS}
        >
          {loadingGPS ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.gpsBtnText}>Refresh GPS</Text>
          )}
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder="Enter or fetch GPS location"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 12,
  },
  header: {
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
  gpsBtn: {
    backgroundColor: '#1D4ED8',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  gpsBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 11,
    fontSize: 14,
  },
});