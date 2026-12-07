import { supabase } from '../lib/supabase';
import { EmergencyAlertRecord } from './deviceHelpers';

export interface CreateAlertPayload {
  userName: string;
  status: 'SAFE' | 'STANDBY' | 'EMERGENCY';
  latitude: number | null;
  longitude: number | null;
  locationLabel: string | null;
  sensorMagnitude: number | null;
  motionAlert: boolean;
  evidenceUri: string | null;
}

export interface UpdateAlertPayload {
  id: string;
  status?: 'SAFE' | 'STANDBY' | 'EMERGENCY';
  locationLabel?: string | null;
  evidenceUri?: string | null;
}

export interface EmergencyAlertRow {
  id: string;
  user_name: string;
  status: 'SAFE' | 'STANDBY' | 'EMERGENCY';
  latitude: number | null;
  longitude: number | null;
  location_label: string | null;
  sensor_magnitude: number | null;
  motion_alert: boolean;
  evidence_uri: string | null;
  created_at: string;
}

function hasSupabaseConfig(): boolean {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key =
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(url && url.trim().length > 0 && key && key.trim().length > 0);
}

export async function pushAlertToSupabase(
  alert: EmergencyAlertRecord
): Promise<boolean> {
  if (!hasSupabaseConfig()) {
    return false;
  }

  try {
    const { error } = await supabase.from('emergency_alerts').insert({
      user_name: alert.userName,
      status: alert.status,
      latitude: alert.location?.latitude ?? null,
      longitude: alert.location?.longitude ?? null,
      location_label: alert.location?.label ?? null,
      sensor_magnitude: alert.sensor?.magnitude ?? null,
      motion_alert: alert.sensor?.motionAlert ?? false,
      evidence_uri: alert.evidenceUri ?? null,
      created_at: alert.createdAt || new Date().toISOString(),
    });

    if (error) {
      console.warn('Supabase insert failed (saved offline):', error.message);
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

export async function fetchRecentAlertsFromSupabase(
  limit = 10
): Promise<EmergencyAlertRow[]> {
  if (!hasSupabaseConfig()) {
    return [];
  }

  try {
    const { data, error } = await supabase
      .from('emergency_alerts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.warn('Supabase fetch failed:', error.message);
      return [];
    }

    return (data as EmergencyAlertRow[]) ?? [];
  } catch {
    return [];
  }
}