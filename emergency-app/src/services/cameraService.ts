import { Camera } from 'expo-camera';
import { PermissionCheckResult } from './locationService';

export async function ensureCameraPermission(): Promise<PermissionCheckResult> {
  try {
    const existing = await Camera.getCameraPermissionsAsync();
    if (existing.status === 'granted') {
      return { granted: true, message: 'Camera permission granted.' };
    }

    const requested = await Camera.requestCameraPermissionsAsync();
    if (requested.status === 'granted') {
      return { granted: true, message: 'Camera permission granted.' };
    }

    return {
      granted: false,
      message: 'Camera permission denied. Evidence capture is disabled.',
    };
  } catch {
    return {
      granted: false,
      message: 'Camera unavailable on this device.',
    };
  }
}