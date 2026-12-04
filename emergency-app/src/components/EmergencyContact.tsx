import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { EmergencyButton } from './EmergencyButton';

type EmergencyContactProps = {
  userName: string;
  bloodType: string;
  medicalNotes: string;
  contactName: string;
  phone: string;
  relationship?: string;
  onCall: () => void;
};

export function EmergencyContact({
  userName,
  bloodType,
  medicalNotes,
  contactName,
  phone,
  relationship = 'Emergency Contact',
  onCall,
}: EmergencyContactProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.row}>
        <Text style={styles.bold}>User:</Text> {userName || 'Not set'} •{' '}
        <Text style={styles.bold}>Blood:</Text> {bloodType || '—'}
      </Text>
      <Text style={styles.row}>
        <Text style={styles.bold}>Medical Notes:</Text> {medicalNotes || 'None listed'}
      </Text>
      <Text style={styles.row}>
        <Text style={styles.bold}>{relationship}:</Text>{' '}
        {contactName || 'Not set'} ({phone || 'No number'})
      </Text>
      {!!phone && (
        <View style={styles.callWrap}>
          <EmergencyButton
            label={`Call ${contactName || 'Emergency Contact'}`}
            variant="success"
            onPress={onCall}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 4 },
  row: { fontSize: 14, color: '#374151', marginBottom: 6 },
  bold: { fontWeight: '700', color: '#111827' },
  callWrap: { flexDirection: 'row', marginTop: 8 },
});