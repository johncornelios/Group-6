import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';

export interface EvidenceCardProps {
  evidenceUri?: string | null;
  onCapturePress: () => void;
  onClearPress: () => void;
}

export function EvidenceCard({
  evidenceUri = null,
  onCapturePress,
  onClearPress,
}: EvidenceCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Photo Evidence</Text>
        <TouchableOpacity style={styles.captureBtn} onPress={onCapturePress}>
          <Text style={styles.captureText}>
            {evidenceUri ? 'Retake Photo' : 'Capture Evidence'}
          </Text>
        </TouchableOpacity>
      </View>

      {evidenceUri ? (
        <View style={styles.previewWrap}>
          <Image source={{ uri: evidenceUri }} style={styles.image} />
          <TouchableOpacity onPress={onClearPress} style={styles.clearBtn}>
            <Text style={styles.clearText}>Remove Photo</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <Text style={styles.placeholder}>No photo evidence captured yet.</Text>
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
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 16, fontWeight: '700', color: '#111827' },
  captureBtn: {
    backgroundColor: '#374151',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  captureText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  placeholder: { fontSize: 13, color: '#6B7280', marginTop: 8 },
  previewWrap: { marginTop: 10 },
  image: { width: '100%', height: 170, borderRadius: 8 },
  clearBtn: { marginTop: 8, alignSelf: 'flex-end' },
  clearText: { color: '#DC2626', fontSize: 12, fontWeight: '600' },
});