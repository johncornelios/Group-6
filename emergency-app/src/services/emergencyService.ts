import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';
import { AlertStatus, EmergencyAlert, SavedEmergencyProfile } from '../types/emergency';

const ALERTS_CACHE_KEY = '@emergency_alerts_cache_v1';
const PROFILE_STORAGE_KEY = '@emergency_saved_profile_v1';

export const DEFAULT_PROFILE: SavedEmergencyProfile = {
  fullName: '',
  bloodType: 'O+',
  medicalNotes: '',
  contactName: '',
  contactPhone: '',
};

export async function saveCachedAlerts(alerts: EmergencyAlert[]): Promise<void> {
  await AsyncStorage.setItem(ALERTS_CACHE_KEY, JSON.stringify(alerts));
}

export async function getCachedAlerts(): Promise<EmergencyAlert[]> {
  const raw = await AsyncStorage.getItem(ALERTS_CACHE_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function getSavedProfile(): Promise<SavedEmergencyProfile> {
  const raw = await AsyncStorage.getItem(PROFILE_STORAGE_KEY);
  return raw ? { ...DEFAULT_PROFILE, ...JSON.parse(raw) } : DEFAULT_PROFILE;
}

export async function saveEmergencyProfile(profile: SavedEmergencyProfile): Promise<void> {
  await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
}

export async function clearEmergencyProfile(): Promise<void> {
  await AsyncStorage.removeItem(PROFILE_STORAGE_KEY);
}

// READ
export async function fetchEmergencyAlerts(): Promise<{
  alerts: EmergencyAlert[];
  fromCache: boolean;
}> {
  try {
    const { data, error } = await supabase
      .from('emergency_alerts')
      .select('id, created_at, alert_type, location, status')
      .order('id', { ascending: false });

    if (error) throw new Error(error.message);

    const rows = data ?? [];
    await saveCachedAlerts(rows);
    return { alerts: rows, fromCache: false };
  } catch {
    const cached = await getCachedAlerts();
    return { alerts: cached, fromCache: true };
  }
}

// CREATE
export async function createEmergencyAlert(payload: {
  alert_type: string;
  location: string;
  status?: AlertStatus;
}): Promise<EmergencyAlert> {
  const { data, error } = await supabase
    .from('emergency_alerts')
    .insert([
      {
        alert_type: payload.alert_type.trim(),
        location: payload.location.trim(),
        status: payload.status ?? 'ACTIVE',
      },
    ])
    .select('id, created_at, alert_type, location, status')
    .single();

  if (error) throw new Error(error.message);

  const current = await getCachedAlerts();
  await saveCachedAlerts([data, ...current]);
  return data;
}

// UPDATE
export async function updateEmergencyAlert(
  id: number,
  updates: Partial<Pick<EmergencyAlert, 'alert_type' | 'location' | 'status'>>
): Promise<EmergencyAlert> {
  const { data, error } = await supabase
    .from('emergency_alerts')
    .update(updates)
    .eq('id', id)
    .select('id, created_at, alert_type, location, status')
    .single();

  if (error) throw new Error(error.message);

  const current = await getCachedAlerts();
  const next = current.map((item) => (item.id === id ? { ...item, ...data } : item));
  await saveCachedAlerts(next);
  return data;
}

// DELETE
export async function deleteEmergencyAlert(id: number): Promise<void> {
  const { error } = await supabase
    .from('emergency_alerts')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);

  const current = await getCachedAlerts();
  await saveCachedAlerts(current.filter((item) => item.id !== id));
}