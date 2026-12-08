import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { Accelerometer, Gyroscope } from 'expo-sensors';
import { Linking, Alert, Platform } from 'react-native';

export interface SensorReading {
  x: number;
  y: number;
  z: number;
  magnitude: number;
  motionAlert: boolean;
  gyroMagnitude: number;
  sensorAvailable: boolean;
}

export async function resolvePlaceNameFromCoords(
  latitude: number,
  longitude: number
): Promise<string | null> {
  try {
    const places = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (Array.isArray(places) && places.length > 0) {
      const p = places[0];
      const parts = [
        p.name || p.street,
        p.subregion || p.district,
        p.city || p.region,
        p.country,
      ].filter((v): v is string => Boolean(v && v.trim().length > 0));

      const uniqueParts = Array.from(new Set(parts));
      if (uniqueParts.length > 0) {
        return uniqueParts.join(', ');
      }
    }
  } catch {
    // Fallback below if reverse geocoding fails
  }
  return null;
}

export async function getCurrentLocationLabel(): Promise<{
  label: string;
  permissionStatus: string;
  fallbackUsed: boolean;
  latitude: number | null;
  longitude: number | null;
}> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return {
        label: '',
        permissionStatus: status,
        fallbackUsed: true,
        latitude: null,
        longitude: null,
      };
    }

    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    const { latitude, longitude } = pos.coords;
    const placeName = await resolvePlaceNameFromCoords(latitude, longitude);

    if (placeName) {
      return {
        label: placeName,
        permissionStatus: status,
        fallbackUsed: false,
        latitude,
        longitude,
      };
    }

    return {
      label: '',
      permissionStatus: status,
      fallbackUsed: true,
      latitude,
      longitude,
    };
  } catch {
    return {
      label: '',
      permissionStatus: 'error',
      fallbackUsed: true,
      latitude: null,
      longitude: null,
    };
  }
}

export function buildGoogleLocationUrl(enteredPlace: string): string | null {
  const clean = (enteredPlace || '').trim();
  if (!clean) return null;

  const coordMatch = clean.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
  if (coordMatch && coordMatch[1] && coordMatch[2]) {
    return `https://www.google.com/maps/search/?api=1&query=${coordMatch[1]},${coordMatch[2]}`;
  }

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    clean
  )}`;
}

export async function openGoogleLocation(enteredPlace: string): Promise<void> {
  const url = buildGoogleLocationUrl(enteredPlace);
  if (!url) {
    Alert.alert('Enter Any Place', 'Type any place name to open in Google Maps.');
    return;
  }

  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Google Location Error', 'Unable to open Google Maps.');
  }
}

export async function capturePhotoEvidence(): Promise<string | null> {
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Camera Permission Denied',
        'Enable camera access in device settings to capture photo evidence.'
      );
      return null;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: false,
      quality: 0.7,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }

    return result.assets[0].uri;
  } catch {
    Alert.alert('Camera Unavailable', 'Unable to open camera on this device.');
    return null;
  }
}

export function callEmergencyContact(phone: string): void {
  const cleanPhone = phone.replace(/[^\d+]/g, '');
  const url = `tel:${cleanPhone}`;
  void Linking.openURL(url).catch(() => {
    Alert.alert('Call Unavailable', `Cannot place call to ${phone}.`);
  });
}

export function smsEmergencyContact(
  phone: string,
  reporterName: string,
  alertType: string,
  placeLocation: string
): void {
  const cleanPhone = phone.replace(/[^\d+]/g, '');
  const body = `SOS Alert from ${reporterName} | Type: ${alertType} | Place: ${placeLocation}`;
  const separator = Platform.OS === 'ios' ? '&' : '?';
  const url = `sms:${cleanPhone}${separator}body=${encodeURIComponent(body)}`;
  void Linking.openURL(url).catch(() => {
    Alert.alert('SMS Unavailable', 'Cannot open SMS app on this device.');
  });
}

export function subscribeMotionSensor(
  onReading: (reading: SensorReading) => void
): () => void {
  let latestAccel = { x: 0, y: 0, z: 1, magnitude: 1, motionAlert: false };
  let latestGyroMag = 0;
  let hasAnyReading = false;

  Accelerometer.setUpdateInterval(400);
  Gyroscope.setUpdateInterval(400);

  const accelSub = Accelerometer.addListener(({ x, y, z }) => {
    hasAnyReading = true;
    const magnitude = Number(Math.sqrt(x * x + y * y + z * z).toFixed(2));
    const motionAlert = magnitude > 1.8;
    latestAccel = {
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
      z: Number(z.toFixed(2)),
      magnitude,
      motionAlert,
    };
    onReading({
      ...latestAccel,
      gyroMagnitude: latestGyroMag,
      sensorAvailable: true,
    });
  });

  const gyroSub = Gyroscope.addListener(({ x, y, z }) => {
    hasAnyReading = true;
    latestGyroMag = Number(Math.sqrt(x * x + y * y + z * z).toFixed(2));
    onReading({
      ...latestAccel,
      gyroMagnitude: latestGyroMag,
      sensorAvailable: true,
    });
  });

  const fallbackTimer = setTimeout(() => {
    if (!hasAnyReading) {
      onReading({
        x: 0,
        y: 0,
        z: 1,
        magnitude: 1,
        motionAlert: false,
        gyroMagnitude: 0,
        sensorAvailable: false,
      });
    }
  }, 1500);

  return () => {
    clearTimeout(fallbackTimer);
    accelSub.remove();
    gyroSub.remove();
  };
}