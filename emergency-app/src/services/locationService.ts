import * as Location from 'expo-location';
import { LocationData } from '../utils/emergencyHelpers';

export interface PermissionCheckResult {
  granted: boolean;
  message: string;
}

export async function ensureLocationPermission(): Promise<PermissionCheckResult> {
  try {
    const existing = await Location.getForegroundPermissionsAsync();
    if (existing.status === 'granted') {
      return { granted: true, message: 'Location permission granted.' };
    }

    const requested = await Location.requestForegroundPermissionsAsync();
    if (requested.status === 'granted') {
      return { granted: true, message: 'Location permission granted.' };
    }

    return {
      granted: false,
      message: 'Location permission denied. Using fallback/last known area.',
    };
  } catch {
    return {
      granted: false,
      message: 'Unable to verify location permission.',
    };
  }
}

export async function getCurrentLocationLabel(): Promise<LocationData> {
  const perm = await ensureLocationPermission();
  if (!perm.granted) {
    return {
      latitude: null,
      longitude: null,
      label: 'Fallback Location: Community Zone (Permission Denied)',
      isFallback: true,
    };
  }

  try {
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const { latitude, longitude } = pos.coords;

    let label = `GPS: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
    try {
      const addresses = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (addresses.length > 0) {
        const place = addresses[0];
        const parts = [place.street, place.district, place.city].filter(Boolean);
        if (parts.length > 0) {
          label = parts.join(', ');
        }
      }
    } catch {
      // Keep coordinate label if reverse geocoding fails offline
    }

    return {
      latitude,
      longitude,
      label,
      isFallback: false,
    };
  } catch {
    return {
      latitude: null,
      longitude: null,
      label: 'GPS signal unavailable — check location settings',
      isFallback: true,
    };
  }
}