// @ts-nocheck
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { Accelerometer } from 'expo-sensors';
import { Linking, Alert, Platform } from 'react-native';

export interface SensorReading {
  x: number;
  y: number;
  z: number;
  magnitude: number;
  motionAlert: boolean;
}

export async function getCurrentGPS(): Promise<string> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Location permission denied. Enable GPS in settings.');
  }

  const loc = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  return `${loc.coords.latitude.toFixed(5)}, ${loc.coords.longitude.toFixed(5)}`;
}

export async function getCurrentLocationLabel(): Promise<string> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return 'GPS Permission Denied';
    }

    const loc = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    const coords = `${loc.coords.latitude.toFixed(5)}, ${loc.coords.longitude.toFixed(5)}`;

    try {
      const places = await Location.reverseGeocodeAsync({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });
      if (places && places.length > 0) {
        const p = places[0];
        const parts = [p.name, p.street, p.city].filter(Boolean);
        if (parts.length > 0) {
          return `${parts.join(', ')} (${coords})`;
        }
      }
    } catch {
      // Fallback to raw coordinates if reverse geocoding is unavailable
    }

    return coords;
  } catch {
    return '8.46763, 124.64271 (CDO Fallback)';
  }
}

export async function capturePhotoEvidence(): Promise<string | null> {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Camera permission denied. Enable Camera access in settings.');
  }

  const result = await ImagePicker.launchCameraAsync({
    allowsEditing: true,
    quality: 0.5,
  });

  if (!result.canceled && result.assets && result.assets.length > 0) {
    return result.assets[0].uri;
  }
  return null;
}

export async function callEmergencyContact(phoneNumber: string): Promise<void> {
  const cleanNumber = phoneNumber.replace(/[^0-9+]/g, '');
  const url = `tel:${cleanNumber}`;
  const supported = await Linking.canOpenURL(url);

  if (supported) {
    await Linking.openURL(url);
  } else {
    Alert.alert('Dialer Unavailable', `Please dial ${cleanNumber} manually.`);
  }
}

export async function smsEmergencyContact(
  phoneNumber: string,
  userName: string,
  alertType: string,
  location: string
): Promise<void> {
  const cleanNumber = phoneNumber.replace(/[^0-9+]/g, '');
  const message = `SOS EMERGENCY from ${userName}! Type: ${
    alertType || 'General Emergency'
  }. My GPS Location: https://maps.google.com/?q=${encodeURIComponent(location)}`;

  const separator = Platform.OS === 'ios' ? '&' : '?';
  const url = `sms:${cleanNumber}${separator}body=${encodeURIComponent(message)}`;

  const supported = await Linking.canOpenURL(url);
  if (supported) {
    await Linking.openURL(url);
  } else {
    Alert.alert('SMS Unavailable', `Message to ${cleanNumber}:\n${message}`);
  }
}

export function subscribeMotionSensor(
  onReading?: (reading: SensorReading) => void
) {
  let active = true;
  let subscription: { remove: () => void } | null = null;

  Accelerometer.isAvailableAsync()
    .then((available) => {
      if (!active || !available) return;

      Accelerometer.setUpdateInterval(150);
      subscription = Accelerometer.addListener(({ x, y, z }) => {
        if (!active) return;
        const magnitude = Number(Math.sqrt(x * x + y * y + z * z).toFixed(2));
        const motionAlert = magnitude > 1.85;
        if (onReading) {
          onReading({
            x: Number(x.toFixed(2)),
            y: Number(y.toFixed(2)),
            z: Number(z.toFixed(2)),
            magnitude,
            motionAlert,
          });
        }
      });
    })
    .catch(() => {
      // Sensor unavailable on this device or environment
    });

  return () => {
    active = false;
    subscription?.remove();
  };
}

export const deviceHelpers = {
  getCurrentGPS,
  getCurrentLocationLabel,
  capturePhotoEvidence,
  callEmergencyContact,
  smsEmergencyContact,
  subscribeMotionSensor,
};