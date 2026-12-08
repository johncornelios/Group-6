import { Platform, Linking } from 'react-native';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { Accelerometer, Gyroscope } from 'expo-sensors';

export interface EmergencyAlertRecord {
  id?: string | number;
  alert_type: string;
  location: string;
  status?: 'SAFE' | 'STANDBY' | 'EMERGENCY' | 'ACTIVE' | string;
  created_at?: string;
}

export interface SensorReading {
  x: number;
  y: number;
  z: number;
  magnitude: number;
  motionAlert: boolean;
  gyroMagnitude: number;
  sensorAvailable: boolean;
}

export interface LocationResult {
  label: string;
  permissionStatus: string;
  fallbackUsed: boolean;
}

export async function getCurrentLocationLabel(): Promise<LocationResult> {
  try {
    if (Platform.OS === 'web') {
      if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
        return await new Promise<LocationResult>((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const lat = pos.coords.latitude.toFixed(5);
              const lng = pos.coords.longitude.toFixed(5);
              resolve({
                label: `Web GPS (${lat}, ${lng})`,
                permissionStatus: 'granted',
                fallbackUsed: false,
              });
            },
            () => {
              resolve({
                label: 'Balulang, Cagayan de Oro City (Web Fallback)',
                permissionStatus: 'denied',
                fallbackUsed: true,
              });
            },
            { timeout: 6000 }
          );
        });
      }

      return {
        label: 'Balulang, Cagayan de Oro City (Web Default)',
        permissionStatus: 'unavailable',
        fallbackUsed: true,
      };
    }

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return {
        label: 'Balulang, Cagayan de Oro City (Permission Fallback)',
        permissionStatus: status,
        fallbackUsed: true,
      };
    }

    const current = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    const lat = current.coords.latitude.toFixed(5);
    const lng = current.coords.longitude.toFixed(5);

    return {
      label: `GPS (${lat}, ${lng})`,
      permissionStatus: status,
      fallbackUsed: false,
    };
  } catch {
    return {
      label: 'Balulang, Cagayan de Oro City (Safe Fallback)',
      permissionStatus: 'error',
      fallbackUsed: true,
    };
  }
}

export async function capturePhotoEvidence(): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.7,
      });

      if (result.canceled || !result.assets?.[0]?.uri) {
        return null;
      }
      return result.assets[0].uri;
    }

    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      const galleryResult = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.7,
      });

      if (galleryResult.canceled || !galleryResult.assets?.[0]?.uri) {
        return null;
      }
      return galleryResult.assets[0].uri;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.7,
    });

    if (result.canceled || !result.assets?.[0]?.uri) {
      return null;
    }

    return result.assets[0].uri;
  } catch {
    return null;
  }
}

export function subscribeMotionSensor(
  onReading: (reading: SensorReading) => void
) {
  let active = true;
  let accelSub: { remove: () => void } | null = null;
  let gyroSub: { remove: () => void } | null = null;

  let latestAccel = {
    x: 0,
    y: 0,
    z: 1,
    magnitude: 1,
    motionAlert: false,
  };
  let latestGyroMag = 0;

  const emit = (sensorAvailable: boolean) => {
    if (!active) return;
    onReading({
      ...latestAccel,
      gyroMagnitude: latestGyroMag,
      sensorAvailable,
    });
  };

  const hasValidAccel =
    Platform.OS !== 'web' &&
    Boolean(Accelerometer) &&
    typeof Accelerometer.addListener === 'function' &&
    typeof Accelerometer.isAvailableAsync === 'function';

  if (!hasValidAccel) {
    emit(false);
    return () => {
      active = false;
    };
  }

  Accelerometer.isAvailableAsync()
    .then((available) => {
      if (!active || !available) {
        emit(false);
        return;
      }

      try {
        if (typeof Accelerometer.setUpdateInterval === 'function') {
          Accelerometer.setUpdateInterval(150);
        }

        accelSub = Accelerometer.addListener(({ x, y, z }) => {
          const magnitude = Number(Math.sqrt(x * x + y * y + z * z).toFixed(2));
          latestAccel = {
            x: Number(x.toFixed(2)),
            y: Number(y.toFixed(2)),
            z: Number(z.toFixed(2)),
            magnitude,
            motionAlert: magnitude > 1.85,
          };
          emit(true);
        });
      } catch {
        emit(false);
      }
    })
    .catch(() => {
      emit(false);
    });

  const hasValidGyro =
    Boolean(Gyroscope) &&
    typeof Gyroscope.addListener === 'function' &&
    typeof Gyroscope.isAvailableAsync === 'function';

  if (hasValidGyro) {
    Gyroscope.isAvailableAsync()
      .then((available) => {
        if (!active || !available) return;

        try {
          if (typeof Gyroscope.setUpdateInterval === 'function') {
            Gyroscope.setUpdateInterval(200);
          }

          gyroSub = Gyroscope.addListener(({ x, y, z }) => {
            latestGyroMag = Number(Math.sqrt(x * x + y * y + z * z).toFixed(2));
            emit(true);
          });
        } catch {
          // Ignore if gyroscope is unsupported
        }
      })
      .catch(() => {});
  }

  return () => {
    active = false;
    try {
      accelSub?.remove();
      gyroSub?.remove();
    } catch {
      // Safe cleanup
    }
  };
}

export async function callEmergencyContact(phone: string): Promise<void> {
  const cleanPhone = phone.replace(/[^+\d]/g, '');
  const url = `tel:${cleanPhone}`;
  try {
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    }
  } catch {
    // Ignore on unsupported devices
  }
}

export async function smsEmergencyContact(
  phone: string,
  senderName: string,
  emergencyText: string,
  locationText: string
): Promise<void> {
  const cleanPhone = phone.replace(/[^+\d]/g, '');
  const body = encodeURIComponent(
    `SOS from ${senderName}: ${emergencyText} | Location: ${locationText}`
  );
  const separator = Platform.OS === 'ios' ? '&' : '?';
  const url = `sms:${cleanPhone}${separator}body=${body}`;
  try {
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    }
  } catch {
    // Ignore on unsupported devices
  }
}