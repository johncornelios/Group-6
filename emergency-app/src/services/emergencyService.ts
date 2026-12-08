import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';

export type AlertStatusType = 'SAFE' | 'STANDBY' | 'EMERGENCY';

export interface SensorSnapshot {
  x: number;
  y: number;
  z: number;
  magnitude: number;
  gyroMagnitude?: number;
  motionAlert: boolean;
}

export interface LocationSnapshot {
  latitude: number | null;
  longitude: number | null;
  label: string;
}

export interface EmergencyAlertItem {
  id: string;
  userName: string;
  alert_type?: string;
  location?: string | LocationSnapshot;
  latitude?: number | null;
  longitude?: number | null;
  label?: string;
  sensor?: SensorSnapshot;
  evidenceUri?: string | null;
  status: AlertStatusType;
  createdAt: string;
  created_at?: string;
}

export interface CreateAlertPayload {
  userName: string;
  alert_type?: string;
  location?: string | LocationSnapshot;
  latitude?: number | null;
  longitude?: number | null;
  label?: string;
  sensor?: SensorSnapshot;
  evidenceUri?: string | null;
  status?: AlertStatusType;
}

export interface UpdateAlertPayload {
  id: string;
  userName?: string;
  alert_type?: string;
  location?: string | LocationSnapshot;
  latitude?: number | null;
  longitude?: number | null;
  label?: string;
  sensor?: SensorSnapshot;
  evidenceUri?: string | null;
  status?: AlertStatusType;
}

const LOCAL_ALERTS_KEY = '@group6_emergency_alerts_v1';
const TABLE_NAME = 'emergency_alerts';

function isValidStatus(value: unknown): value is AlertStatusType {
  return value === 'SAFE' || value === 'STANDBY' || value === 'EMERGENCY';
}

function normalizeLocationLabel(loc?: string | LocationSnapshot, fallbackLabel?: string): string {
  if (typeof loc === 'string' && loc.trim().length > 0) return loc;
  if (loc && typeof loc === 'object' && loc.label) return loc.label;
  if (fallbackLabel && fallbackLabel.trim().length > 0) return fallbackLabel;
  return 'Balulang, Cagayan de Oro City';
}

function normalizeRecord(raw: Record<string, unknown>): EmergencyAlertItem {
  const nowIso = new Date().toISOString();
  const statusVal: AlertStatusType = isValidStatus(raw.status) ? raw.status : 'EMERGENCY';
  const locObj =
    raw.location && typeof raw.location === 'object'
      ? (raw.location as LocationSnapshot)
      : undefined;

  const createdAtStr =
    typeof raw.createdAt === 'string'
      ? raw.createdAt
      : typeof raw.created_at === 'string'
      ? raw.created_at
      : nowIso;

  return {
    id: String(raw.id ?? `local-${Date.now()}`),
    userName:
      typeof raw.userName === 'string' && raw.userName.trim().length > 0
        ? raw.userName
        : 'Mary Angel M. Amolato',
    alert_type:
      typeof raw.alert_type === 'string' && raw.alert_type.trim().length > 0
        ? raw.alert_type
        : 'SOS Emergency',
    location: normalizeLocationLabel(
      raw.location as string | LocationSnapshot | undefined,
      typeof raw.label === 'string' ? raw.label : undefined
    ),
    latitude:
      typeof raw.latitude === 'number'
        ? raw.latitude
        : locObj && typeof locObj.latitude === 'number'
        ? locObj.latitude
        : null,
    longitude:
      typeof raw.longitude === 'number'
        ? raw.longitude
        : locObj && typeof locObj.longitude === 'number'
        ? locObj.longitude
        : null,
    label: normalizeLocationLabel(
      raw.location as string | LocationSnapshot | undefined,
      typeof raw.label === 'string' ? raw.label : undefined
    ),
    sensor:
      raw.sensor && typeof raw.sensor === 'object'
        ? (raw.sensor as SensorSnapshot)
        : undefined,
    evidenceUri:
      typeof raw.evidenceUri === 'string' ? raw.evidenceUri : null,
    status: statusVal,
    createdAt: createdAtStr,
    created_at: createdAtStr,
  };
}

async function readLocalAlerts(): Promise<EmergencyAlertItem[]> {
  try {
    const json = await AsyncStorage.getItem(LOCAL_ALERTS_KEY);
    if (!json) return [];
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => normalizeRecord(item as Record<string, unknown>));
  } catch {
    return [];
  }
}

async function writeLocalAlerts(items: EmergencyAlertItem[]): Promise<void> {
  try {
    await AsyncStorage.setItem(LOCAL_ALERTS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage write failure
  }
}

export async function fetchAlertsService(): Promise<EmergencyAlertItem[]> {
  const localItems = await readLocalAlerts();

  try {
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return localItems;
    }

    if (Array.isArray(data) && data.length > 0) {
      const normalized = data.map((row) =>
        normalizeRecord(row as Record<string, unknown>)
      );
      await writeLocalAlerts(normalized);
      return normalized;
    }

    return localItems;
  } catch {
    return localItems;
  }
}

export async function createAlertService(
  payload: CreateAlertPayload
): Promise<EmergencyAlertItem> {
  const createdAt = new Date().toISOString();
  const statusVal: AlertStatusType = payload.status ?? 'EMERGENCY';
  const locObj =
    payload.location && typeof payload.location === 'object'
      ? payload.location
      : undefined;

  const locationLabel = normalizeLocationLabel(payload.location, payload.label);
  const lat =
    typeof payload.latitude === 'number'
      ? payload.latitude
      : locObj && typeof locObj.latitude === 'number'
      ? locObj.latitude
      : null;
  const lng =
    typeof payload.longitude === 'number'
      ? payload.longitude
      : locObj && typeof locObj.longitude === 'number'
      ? locObj.longitude
      : null;

  const fallbackRecord: EmergencyAlertItem = {
    id: `alert-${Date.now()}`,
    userName: payload.userName || 'Mary Angel M. Amolato',
    alert_type: payload.alert_type || 'SOS Emergency',
    location: locationLabel,
    latitude: lat,
    longitude: lng,
    label: locationLabel,
    sensor: payload.sensor,
    evidenceUri: payload.evidenceUri ?? null,
    status: statusVal,
    createdAt,
    created_at: createdAt,
  };

  try {
    const dbRow = {
      user_name: fallbackRecord.userName,
      alert_type: fallbackRecord.alert_type,
      location: locationLabel,
      latitude: lat,
      longitude: lng,
      label: locationLabel,
      sensor: payload.sensor ?? null,
      evidence_uri: payload.evidenceUri ?? null,
      status: statusVal,
      created_at: createdAt,
    };

    const { data, error } = await supabase
      .from(TABLE_NAME)
      .insert([dbRow])
      .select()
      .single();

    const saved =
      !error && data
        ? normalizeRecord({
            ...(data as Record<string, unknown>),
            userName:
              (data as Record<string, unknown>).userName ??
              (data as Record<string, unknown>).user_name ??
              fallbackRecord.userName,
            evidenceUri:
              (data as Record<string, unknown>).evidenceUri ??
              (data as Record<string, unknown>).evidence_uri ??
              fallbackRecord.evidenceUri,
          })
        : fallbackRecord;

    const current = await readLocalAlerts();
    await writeLocalAlerts([saved, ...current]);
    return saved;
  } catch {
    const current = await readLocalAlerts();
    await writeLocalAlerts([fallbackRecord, ...current]);
    return fallbackRecord;
  }
}

export async function updateAlertService(
  payload: UpdateAlertPayload
): Promise<EmergencyAlertItem> {
  const current = await readLocalAlerts();
  const existing = current.find((item) => item.id === payload.id);

  const nextStatus: AlertStatusType =
    payload.status ?? existing?.status ?? 'EMERGENCY';
  const nextLabel = normalizeLocationLabel(
    payload.location ?? existing?.location,
    payload.label ?? existing?.label
  );

  const updatedFallback: EmergencyAlertItem = {
    id: payload.id,
    userName: payload.userName ?? existing?.userName ?? 'Mary Angel M. Amolato',
    alert_type: payload.alert_type ?? existing?.alert_type ?? 'SOS Emergency',
    location: nextLabel,
    latitude:
      typeof payload.latitude === 'number'
        ? payload.latitude
        : existing?.latitude ?? null,
    longitude:
      typeof payload.longitude === 'number'
        ? payload.longitude
        : existing?.longitude ?? null,
    label: nextLabel,
    sensor: payload.sensor ?? existing?.sensor,
    evidenceUri:
      payload.evidenceUri !== undefined
        ? payload.evidenceUri
        : existing?.evidenceUri ?? null,
    status: nextStatus,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
    created_at: existing?.created_at ?? new Date().toISOString(),
  };

  try {
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .update({
        alert_type: updatedFallback.alert_type,
        location: nextLabel,
        label: nextLabel,
        status: nextStatus,
      })
      .eq('id', payload.id)
      .select()
      .single();

    const finalRecord =
      !error && data
        ? normalizeRecord({
            ...updatedFallback,
            ...(data as Record<string, unknown>),
          })
        : updatedFallback;

    const nextList = current.map((item) =>
      item.id === payload.id ? finalRecord : item
    );
    await writeLocalAlerts(nextList);
    return finalRecord;
  } catch {
    const nextList = current.map((item) =>
      item.id === payload.id ? updatedFallback : item
    );
    await writeLocalAlerts(nextList);
    return updatedFallback;
  }
}

export async function deleteAlertService(id: string | number): Promise<string> {
  const stringId = String(id);
  try {
    await supabase.from(TABLE_NAME).delete().eq('id', stringId);
  } catch {
    // Ignore remote error and remove locally
  }

  const current = await readLocalAlerts();
  const filtered = current.filter((item) => String(item.id) !== stringId);
  await writeLocalAlerts(filtered);
  return stringId;
}