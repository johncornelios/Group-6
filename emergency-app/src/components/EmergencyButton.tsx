import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';

type EmergencyButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'success';
  disabled?: boolean;
};

export function EmergencyButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
}: EmergencyButtonProps) {
  return (
    <TouchableOpacity
      style={[
        styles.button,
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        variant === 'success' && styles.success,
        disabled && styles.disabled,
      ]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text
        style={[
          styles.text,
          variant === 'secondary' ? styles.secondaryText : styles.lightText,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
    minWidth: 145,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: '#dc2626' },
  secondary: {
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  success: { backgroundColor: '#16a34a' },
  disabled: { opacity: 0.6 },
  text: { fontWeight: '700', fontSize: 14, textAlign: 'center' },
  lightText: { color: '#fff' },
  secondaryText: { color: '#1e293b' },
});