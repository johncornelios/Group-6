import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'warning';

export interface EmergencyButtonProps {
  title: string;
  onPress: () => void | Promise<void>;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
}

export function EmergencyButton({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
}: EmergencyButtonProps) {
  const bgColor =
    variant === 'danger'
      ? '#DC2626'
      : variant === 'warning'
      ? '#D97706'
      : variant === 'secondary'
      ? '#374151'
      : '#1D4ED8';

  return (
    <TouchableOpacity
      style={[
        styles.btn,
        { backgroundColor: bgColor, opacity: disabled || loading ? 0.7 : 1 },
      ]}
      onPress={() => void onPress()}
      disabled={disabled || loading}
    >
      {loading ? (
        <ActivityIndicator size="small" color="#FFFFFF" />
      ) : (
        <Text style={styles.text}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  text: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});