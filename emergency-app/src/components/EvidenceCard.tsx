import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { EmergencyButton } from './EmergencyButton';

type EvidenceCardProps = {
  photoUri: string | null;
  onCapturePhoto: () => void;
  onRemovePhoto: () => void;
};

export function EvidenceCard({
  photoUri,
  onCapturePhoto,
  onRemovePhoto,
}: EvidenceCardProps) {
  return (
    <View style={styles.box}>
      <View style={styles.btnWrap}>
        <EmergencyButton
          label={photoUri ? 'Retake Photo Evidence' : 'Capture Photo Evidence'}
          variant="secondary"
          onPress={onCapturePhoto}
        />
      </View>
      {!!photoUri && (
        <View style={styles.previewWrap}>
          <Image source={{ uri: photoUri }} style={styles.image} />
          <TouchableOpacity onPress={onRemovePhoto}>
            <Text style={styles.remove}>Remove Photo Evidence</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginBottom: 12 },
  btnWrap: { flexDirection: 'row' },
  previewWrap: { marginTop: 8, alignItems: 'center' },
  image: { width: '100%', height: 180, borderRadius: 8, marginBottom: 6 },
  remove: { color: '#dc2626', fontWeight: '700', fontSize: 13 },
});