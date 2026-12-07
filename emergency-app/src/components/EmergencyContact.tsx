import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface EmergencyContactProps {
  name: string;
  phone: string;
  relationship: string;
  onCallPress: (phone: string, name: string) => void;
}

export function EmergencyContact({
  name,
  phone,
  relationship,
  onCallPress,
}: EmergencyContactProps) {
  return (
    <View style={styles.rowCard}>
      <View style={styles.info}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.sub}>
          {relationship} • {phone}
        </Text>
      </View>
      <TouchableOpacity style={styles.callBtn} onPress={() => onCallPress(phone, name)}>
        <Text style={styles.callText}>Call</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  rowCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 1,
  },
  info: { flex: 1, paddingRight: 8 },
  name: { fontSize: 14, fontWeight: '700', color: '#111827' },
  sub: { fontSize: 12, color: '#4B5563', marginTop: 2 },
  callBtn: { backgroundColor: '#059669', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 },
  callText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
});