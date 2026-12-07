import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { EmergencyAlertRecord } from '../utils/emergencyHelpers';

export const OFFLINE_ALERTS_KEY = '@group6_offline_emergency_alerts';
const SECURE_USER_PROFILE_KEY = 'group6_secure_user_profile';

export interface SecureUserProfile {
  fullName: string;
  bloodType: string;
  medicalNotes: string;
}

const DEFAULT_PROFILE: SecureUserProfile = {
  fullName: 'Juan Dela Cruz',
  bloodType: 'O+',
  medicalNotes: 'No known drug allergies',
};

export async function saveSecureUserProfile(profile: SecureUserProfile): Promise<void> {
  try {
    await SecureStore.setItemAsync(SECURE_USER_PROFILE_KEY, JSON.stringify(profile));
  } catch (err) {
    console.warn('SecureStore save failed:', err);
  }
}

export async function getSecureUserProfile(): Promise<SecureUserProfile> {
  try {
    const raw = await SecureStore.getItemAsync(SECURE_USER_PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    return JSON.parse(raw) as SecureUserProfile;
  } catch {
    return DEFAULT_PROFILE;
  }
}

export async function saveAlertToOfflineQueue(alert: EmergencyAlertRecord): Promise<EmergencyAlertRecord[]> {
  const existing = await getOfflineAlerts();
  const updated = [alert, ...existing];
  await AsyncStorage.setItem(OFFLINE_ALERTS_KEY, JSON.stringify(updated));
  return updated;
}

export async function getOfflineAlerts(): Promise<EmergencyAlertRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(OFFLINE_ALERTS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as EmergencyAlertRecord[];
  } catch {
    return [];
  }
}

export async function markAlertAsSynced(alertId: string): Promise<EmergencyAlertRecord[]> {
  const current = await getOfflineAlerts();
  const updated = current.map((item) =>
    item.id === alertId ? { ...item, synced: true } : item
  );
  await AsyncStorage.setItem(OFFLINE_ALERTS_KEY, JSON.stringify(updated));
  return updated;
}