import { Platform } from 'react-native';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { Accelerometer } from 'expo-sensors';
import { SensorReading } from '../types/emergency';

export async function getCurrentLocationLabel(): Promise<{
  label: string;
  coords?: { latitude: number; longitude: number };
}> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Location permission was denied. Enter location manually.');
  }

  const pos = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  const { latitude, longitude } = pos.coords;

  try {
    const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
    const parts = [place?.street, place?.district || place?.subregion, place?.city].filter(
      Boolean
    );
    return {
      label:
        parts.length > 0
          ? parts.join(', ')
          : `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
      coords: { latitude, longitude },
    };
  } catch {
    return {
      label: `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
      coords: { latitude, longitude },
    };
  }
}

export async function capturePhotoEvidence(): Promise<string | null> {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Camera permission was denied.');
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 0.6,
  });

  if (result.canceled || !result.assets?.[0]?.uri) {
    return null;
  }

  return result.assets[0].uri;
}

export function subscribeMotionSensor(
  onReading: (reading: SensorReading) => void
): () => void {
  if (Platform.OS === 'web') {
    return () => {};
  }

  let subscription: { remove: () => void } | null = null;
  let active = true;

  Accelerometer.isAvailableAsync()
    .then((available) => {
      if (!active || !available || typeof Accelerometer.addListener !== 'function') {
        return;
      }

      Accelerometer.setUpdateInterval(400);
      subscription = Accelerometer.addListener(({ x, y, z }) => {
        const magnitude = Math.sqrt(x * x + y * y + z * z);
        onReading({
          x,
          y,
          z,
          motionAlert: magnitude > 1.85,
        });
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