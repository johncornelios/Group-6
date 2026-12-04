import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { EmergencyButton } from './EmergencyButton';

type LocationCardProps = {
  location: string;
  onChangeLocation: (text: string) => void;
  onFetchGps: () => void;
};

export function LocationCard({
  location,
  onChangeLocation,
  onFetchGps,
}: LocationCardProps) {
  return (
    <View style={styles.box}>
      <Text style={styles.label}>Current Incident Location</Text>
      <TextInput
        style={styles.input}
        value={location}
        onChangeText={onChangeLocation}
        placeholder="Enter address or fetch GPS coordinates"
      />
      <View style={styles.btnWrap}>
        <EmergencyButton
          label="Use Current GPS Location"
          variant="secondary"
          onPress={onFetchGps}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginBottom: 10 },
  label: { fontSize: 13, fontWeight: '700', color: '#374151', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    backgroundColor: '#fff',
    fontSize: 14,
  },
  btnWrap: { flexDirection: 'row' },
});