import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

export interface EmergencyContactProps {
  name: string;
  phone: string;
  relationship: string;
  onCall: (phone: string) => void | Promise<void>;
  onSms: (phone: string) => void | Promise<void>;
}

export function EmergencyContact({
  name,
  phone,
  relationship,
  onCall,
  onSms,
}: EmergencyContactProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>EMERGENCY CONTACT</Text>
      <Text style={styles.name}>{name}</Text>
      <Text style={styles.meta}>
        {relationship} • {phone}
      </Text>

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.callBtn}
          onPress={() => void onCall(phone)}
        >
          <Text style={styles.btnText}>Call</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.smsBtn}
          onPress={() => void onSms(phone)}
        >
          <Text style={styles.btnText}>Send SOS SMS</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#0F766E',
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F766E',
    letterSpacing: 0.5,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginTop: 4,
  },
  meta: {
    fontSize: 13,
    color: '#4B5563',
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  callBtn: {
    backgroundColor: '#059669',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
  },
  smsBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
  },
  btnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
});