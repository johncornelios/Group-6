import { Alert, Linking, Platform } from 'react-native';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { Accelerometer, Gyroscope } from 'expo-sensors';

export interface SensorReading {
  x: number;
  y: number;
  z: number;
  magnitude: number;
  motionAlert: boolean;
  gyroMagnitude?: number;
  sensorAvailable?: boolean;
}

export interface LocationData {
  latitude: number | null;
  longitude: number | null;
  label: string;
  address?: string;
  permissionStatus: string;
  fallbackUsed: boolean;
}

export interface EmergencyAlertRecord {
  id?: string | number;
  userName?: string;
  user_name?: string;
  alert_type: string;
  location: string;
  status?: string;
  created_at?: string;
  evidenceUri?: string | null;
  sensor?: SensorReading;
}

function isCoordsLikeText(text: string): boolean {
  const cleaned = text.trim();
  if (!cleaned) return true;
  if (/^GPS\s*\(/i.test(cleaned)) return true;
  if (/^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/.test(cleaned)) return true;
  return false;
}

export async function resolvePlaceNameFromCoords(
  latitude: number,
  longitude: number
): Promise<string> {
  if (Platform.OS === 'web') {
    return `GPS (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`;
  }

  try {
    const places = await Location.reverseGeocodeAsync({
      latitude,
      longitude,
    });
    if (Array.isArray(places) && places.length > 0) {
      const p = places[0];
      const parts = [
        p.name,
        p.street,
        p.district,
        p.city || p.subregion,
        p.region,
      ]
        .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
        .filter((v, idx, arr) => arr.indexOf(v) === idx);

      if (parts.length > 0) {
        return parts.join(', ');
      }
    }
  } catch {
    // Fallback below
  }

  return `GPS (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`;
}

export async function getCurrentLocationData(): Promise<LocationData> {
  if (Platform.OS === 'web') {
    return {
      latitude: null,
      longitude: null,
      label: '',
      address: '',
      permissionStatus: 'web-manual',
      fallbackUsed: true,
    };
  }

  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    const status = perm.status || 'undetermined';

    if (status !== 'granted') {
      return {
        latitude: null,
        longitude: null,
        label: '',
        address: '',
        permissionStatus: status,
        fallbackUsed: true,
      };
    }

    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    const lat = pos?.coords?.latitude ?? null;
    const lng = pos?.coords?.longitude ?? null;

    if (typeof lat === 'number' && typeof lng === 'number') {
      const placeName = await resolvePlaceNameFromCoords(lat, lng);
      return {
        latitude: lat,
        longitude: lng,
        label: placeName,
        address: placeName,
        permissionStatus: status,
        fallbackUsed: false,
      };
    }

    return {
      latitude: null,
      longitude: null,
      label: '',
      address: '',
      permissionStatus: status,
      fallbackUsed: true,
    };
  } catch {
    return {
      latitude: null,
      longitude: null,
      label: '',
      address: '',
      permissionStatus: 'unavailable',
      fallbackUsed: true,
    };
  }
}

export async function getCurrentLocationLabel(): Promise<LocationData> {
  return getCurrentLocationData();
}

export function buildGoogleLocationUrl(placeOrCoords?: string | null): string {
  const raw = (placeOrCoords || '').trim();
  if (!raw) return '';

  const gpsMatch = raw.match(
    /GPS\s*\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/i
  );
  if (gpsMatch && gpsMatch[1] && gpsMatch[2]) {
    const lat = Number(gpsMatch[1]);
    const lng = Number(gpsMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${lat},${lng}`
      )}`;
    }
  }

  const pairMatch = raw.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (pairMatch && pairMatch[1] && pairMatch[2]) {
    const lat = Number(pairMatch[1]);
    const lng = Number(pairMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${lat},${lng}`
      )}`;
    }
  }

  if (!isCoordsLikeText(raw)) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      raw
    )}`;
  }

  return '';
}

export async function openGoogleLocation(
  placeOrCoords?: string | null
): Promise<boolean> {
  const url = buildGoogleLocationUrl(placeOrCoords);
  if (!url) {
    Alert.alert(
      'Location Required',
      'Enter or detect a valid place or GPS location first.'
    );
    return false;
  }

  try {
    await Linking.openURL(url);
    return true;
  } catch {
    Alert.alert('Unable to Open Maps', 'Could not open Google Location.');
    return false;
  }
}

export async function capturePhotoEvidence(): Promise<string | null> {
  if (Platform.OS === 'web') {
    Alert.alert(
      'Camera Info',
      'Camera capture works on a mobile device or Expo Go.'
    );
    return null;
  }

  try {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (perm.status !== 'granted') {
      Alert.alert(
        'Camera Permission Needed',
        'Please allow camera access to capture emergency evidence.'
      );
      return null;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      allowsEditing: false,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }

    return result.assets[0]?.uri ?? null;
  } catch {
    Alert.alert('Camera Error', 'Unable to open camera on this device.');
    return null;
  }
}

export function subscribeMotionSensor(
  onUpdate: (reading: SensorReading) => void
): () => void {
  const fallbackReading: SensorReading = {
    x: 0,
    y: 0,
    z: 1,
    magnitude: 1,
    motionAlert: false,
    gyroMagnitude: 0,
    sensorAvailable: false,
  };

  if (Platform.OS === 'web') {
    onUpdate(fallbackReading);
    return () => {};
  }

  let accelSub: { remove?: () => void } | null = null;
  let gyroSub: { remove?: () => void } | null = null;
  let latestGyroMag = 0;

  try {
    if (Accelerometer && typeof Accelerometer.addListener === 'function') {
      Accelerometer.setUpdateInterval?.(400);
      accelSub = Accelerometer.addListener(({ x = 0, y = 0, z = 1 }) => {
        const mag = Number(Math.sqrt(x * x + y * y + z * z).toFixed(2));
        onUpdate({
          x: Number(x.toFixed(2)),
          y: Number(y.toFixed(2)),
          z: Number(z.toFixed(2)),
          magnitude: mag,
          motionAlert: mag > 1.8,
          gyroMagnitude: latestGyroMag,
          sensorAvailable: true,
        });
      });
    } else {
      onUpdate(fallbackReading);
    }

    if (Gyroscope && typeof Gyroscope.addListener === 'function') {
      Gyroscope.setUpdateInterval?.(400);
      gyroSub = Gyroscope.addListener(({ x = 0, y = 0, z = 0 }) => {
        latestGyroMag = Number(Math.sqrt(x * x + y * y + z * z).toFixed(2));
      });
    }
  } catch {
    onUpdate(fallbackReading);
  }

  return () => {
    try {
      accelSub?.remove?.();
      gyroSub?.remove?.();
    } catch {
      // Ignore cleanup error
    }
  };
}

export function callEmergencyContact(phone: string): void {
  const clean = phone.trim();
  if (!clean) {
    Alert.alert('Missing Number', 'Please enter a valid contact number.');
    return;
  }
  void Linking.openURL(`tel:${clean}`);
}

export function smsEmergencyContact(
  phone: string,
  userName: string,
  alertType: string,
  locationLabel: string
): void {
  const clean = phone.trim();
  if (!clean) {
    Alert.alert('Missing Number', 'Please enter a valid contact number.');
    return;
  }
  const msg = encodeURIComponent(
    `EMERGENCY ALERT from ${userName || 'Responder'}: ${
      alertType || 'SOS Emergency'
    } at ${locationLabel || 'Current Location'}.`
  );
  void Linking.openURL(`sms:${clean}?body=${msg}`);
}