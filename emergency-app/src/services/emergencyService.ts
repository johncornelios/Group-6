import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';

export type AlertStatusType = 'SAFE' | 'STANDBY' | 'EMERGENCY' | 'ACTIVE';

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
  alert_type: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  label: string;
  sensor: SensorSnapshot;
  evidenceUri: string | null;
  status: string;
  createdAt: string;
  created_at: string;
}

export interface CreateAlertPayload {
  userName?: string;
  alert_type?: string;
  location?: string | LocationSnapshot;
  latitude?: number | null;
  longitude?: number | null;
  label?: string;
  sensor?: SensorSnapshot;
  evidenceUri?: string | null;
  status?: string;
}

export interface UpdateAlertPayload {
  id: string | number;
  userName?: string;
  alert_type?: string;
  location?: string | LocationSnapshot;
  latitude?: number | null;
  longitude?: number | null;
  label?: string;
  sensor?: SensorSnapshot;
  evidenceUri?: string | null;
  status?: string;
}

const LOCAL_ALERTS_KEY = '@group6_emergency_alerts_v1';
const ID_MAP_KEY = '@group6_emergency_uuid_map_v1';
const TABLE_NAME = 'emergency_alerts';

function uuidToNumericId(uuidStr: string): number {
  const hex = uuidStr.replace(/[^a-fA-F0-9]/g, '').slice(0, 8);
  const parsed = parseInt(hex || '0', 16);
  return Number.isFinite(parsed) && parsed > 0
    ? parsed
    : Math.floor(Date.now() % 1000000000);
}

async function readIdMap(): Promise<Record<number, string>> {
  try {
    const raw = await AsyncStorage.getItem(ID_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function saveIdMapping(uuidStr: string): Promise<number> {
  const numId = uuidToNumericId(uuidStr);
  try {
    const currentMap = await readIdMap();
    currentMap[numId] = uuidStr;
    await AsyncStorage.setItem(ID_MAP_KEY, JSON.stringify(currentMap));
  } catch {
    // Ignore storage error
  }
  return numId;
}

async function resolveUuidFromId(id: string | number): Promise<string> {
  const strId = String(id).trim();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(strId)) {
    return strId;
  }
  const numId = Number(strId);
  if (Number.isFinite(numId)) {
    const map = await readIdMap();
    if (map[numId]) {
      return map[numId];
    }
  }
  return strId;
}

function extractLocationLabel(
  loc?: string | LocationSnapshot,
  fallbackLabel?: string
): string {
  if (typeof loc === 'string' && loc.trim().length > 0) return loc.trim();
  if (loc && typeof loc === 'object' && loc.label?.trim()) {
    return loc.label.trim();
  }
  if (fallbackLabel && fallbackLabel.trim().length > 0) {
    return fallbackLabel.trim();
  }
  return 'Balulang, Cagayan de Oro City';
}

function extractAlertTypeFromLabel(label: string, explicitType?: string): string {
  if (explicitType && explicitType.trim().length > 0) {
    return explicitType.trim();
  }
  const match = label.match(/^\[([^\]]+)\]\s*(.*)$/);
  if (match && match[1]) {
    return match[1].trim();
  }
  return 'SOS Emergency';
}

function formatStoredLocationLabel(alertType: string, locationLabel: string): string {
  const cleanType = (alertType || 'SOS Emergency').trim();
  const cleanLoc = (locationLabel || 'Balulang, Cagayan de Oro City').trim();
  if (cleanLoc.startsWith('[')) return cleanLoc;
  return `[${cleanType}] ${cleanLoc}`;
}

function normalizeDbRow(raw: Record<string, unknown>): EmergencyAlertItem {
  const uuidStr = String(raw.id ?? '');
  if (uuidStr) {
    void saveIdMapping(uuidStr);
  }

  const nowIso = new Date().toISOString();
  const createdAtStr =
    typeof raw.created_at === 'string' && raw.created_at.length > 0
      ? raw.created_at
      : typeof raw.createdAt === 'string' && raw.createdAt.length > 0
      ? raw.createdAt
      : nowIso;

  const rawLocLabel =
    typeof raw.location_label === 'string' && raw.location_label.trim().length > 0
      ? raw.location_label.trim()
      : typeof raw.location === 'string' && raw.location.trim().length > 0
      ? raw.location.trim()
      : 'Balulang, Cagayan de Oro City';

  const parsedAlertType = extractAlertTypeFromLabel(
    rawLocLabel,
    typeof raw.alert_type === 'string' ? raw.alert_type : undefined
  );

  const cleanLocation = rawLocLabel.replace(/^\[[^\]]+\]\s*/, '').trim() || rawLocLabel;
  const mag =
    typeof raw.sensor_magnitude === 'number' ? raw.sensor_magnitude : 1;
  const motion = Boolean(raw.motion_alert);

  return {
    id: uuidStr || String(Date.now()),
    userName:
      typeof raw.user_name === 'string' && raw.user_name.trim().length > 0
        ? raw.user_name.trim()
        : typeof raw.userName === 'string' && raw.userName.trim().length > 0
        ? raw.userName.trim()
        : 'Mary Angel M. Amolato',
    alert_type: parsedAlertType,
    location: cleanLocation,
    latitude: typeof raw.latitude === 'number' ? raw.latitude : null,
    longitude: typeof raw.longitude === 'number' ? raw.longitude : null,
    label: rawLocLabel,
    sensor: {
      x: 0,
      y: 0,
      z: mag,
      magnitude: mag,
      motionAlert: motion,
    },
    evidenceUri:
      typeof raw.evidence_uri === 'string' && raw.evidence_uri.length > 0
        ? raw.evidence_uri
        : typeof raw.evidenceUri === 'string' && raw.evidenceUri.length > 0
        ? raw.evidenceUri
        : null,
    status:
      typeof raw.status === 'string' && raw.status.trim().length > 0
        ? raw.status.trim()
        : 'SAFE',
    createdAt: createdAtStr,
    created_at: createdAtStr,
  };
}

async function readLocalAlerts(): Promise<EmergencyAlertItem[]> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_ALERTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((row) => normalizeDbRow(row as Record<string, unknown>));
  } catch {
    return [];
  }
}

async function writeLocalAlerts(items: EmergencyAlertItem[]): Promise<void> {
  try {
    await AsyncStorage.setItem(LOCAL_ALERTS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage error
  }
}

export async function getCurrentSupabaseUser(): Promise<{
  email: string | null;
  id: string | null;
}> {
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data?.user) {
      return { email: null, id: null };
    }
    return {
      email: data.user.email ?? null,
      id: data.user.id ?? null,
    };
  } catch {
    return { email: null, id: null };
  }
}

export async function loginWithSupabase(
  email: string,
  password: string
): Promise<{ userEmail: string; error: string | null }> {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      return { userEmail: '', error: error.message };
    }
    return {
      userEmail: data.user?.email ?? email.trim(),
      error: null,
    };
  } catch (err) {
    return {
      userEmail: '',
      error: err instanceof Error ? err.message : 'Login failed.',
    };
  }
}

export async function registerWithSupabase(
  email: string,
  password: string
): Promise<{ userEmail: string; error: string | null }> {
  try {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    if (error) {
      return { userEmail: '', error: error.message };
    }
    return {
      userEmail: data.user?.email ?? email.trim(),
      error: null,
    };
  } catch (err) {
    return {
      userEmail: '',
      error: err instanceof Error ? err.message : 'Sign up failed.',
    };
  }
}

export async function logoutFromSupabase(): Promise<void> {
  try {
    await supabase.auth.signOut();
  } catch {
    // Ignore sign out error
  }
}

// READ
export async function fetchAlertsService(): Promise<EmergencyAlertItem[]> {
  try {
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    const normalized = Array.isArray(data)
      ? data.map((row) => normalizeDbRow(row as Record<string, unknown>))
      : [];

    await writeLocalAlerts(normalized);
    return normalized;
  } catch {
    return await readLocalAlerts();
  }
}

// CREATE
export async function createAlertService(
  payload: CreateAlertPayload
): Promise<EmergencyAlertItem> {
  const createdAt = new Date().toISOString();
  const userName = (payload.userName || 'Mary Angel M. Amolato').trim();
  const alertType = (payload.alert_type || 'SOS Emergency').trim();
  const rawLoc = extractLocationLabel(payload.location, payload.label);
  const locObj =
    payload.location && typeof payload.location === 'object'
      ? payload.location
      : undefined;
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

  const statusVal = (payload.status || 'EMERGENCY').trim();
  const combinedLabel = formatStoredLocationLabel(alertType, rawLoc);
  const sensorMag =
    typeof payload.sensor?.magnitude === 'number' ? payload.sensor.magnitude : 1;
  const motionAlert = Boolean(payload.sensor?.motionAlert);
  const evidenceUri = payload.evidenceUri ?? null;

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert([
      {
        user_name: userName,
        status: statusVal,
        latitude: lat,
        longitude: lng,
        location_label: combinedLabel,
        sensor_magnitude: sensorMag,
        motion_alert: motionAlert,
        evidence_uri: evidenceUri,
        created_at: createdAt,
      },
    ])
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to insert alert in Supabase.');
  }

  const savedItem = normalizeDbRow(data as Record<string, unknown>);
  const current = await readLocalAlerts();
  await writeLocalAlerts([savedItem, ...current]);
  return savedItem;
}

// UPDATE
export async function updateAlertService(
  payload: UpdateAlertPayload
): Promise<EmergencyAlertItem> {
  const resolvedUuid = await resolveUuidFromId(payload.id);
  const current = await readLocalAlerts();
  const existing = current.find(
    (item) =>
      item.id === resolvedUuid ||
      uuidToNumericId(item.id) === Number(payload.id)
  );

  const nextUserName = (
    payload.userName ??
    existing?.userName ??
    'Mary Angel M. Amolato'
  ).trim();
  const nextAlertType = (
    payload.alert_type ??
    existing?.alert_type ??
    'SOS Emergency'
  ).trim();
  const nextRawLoc = extractLocationLabel(
    payload.location ?? existing?.location,
    payload.label ?? existing?.label
  );
  const nextStatus = (
    payload.status ??
    existing?.status ??
    'EMERGENCY'
  ).trim();
  const combinedLabel = formatStoredLocationLabel(nextAlertType, nextRawLoc);

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .update({
      user_name: nextUserName,
      status: nextStatus,
      location_label: combinedLabel,
      ...(payload.evidenceUri !== undefined
        ? { evidence_uri: payload.evidenceUri }
        : {}),
    })
    .eq('id', resolvedUuid)
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to update alert in Supabase.');
  }

  const updatedItem = normalizeDbRow(data as Record<string, unknown>);
  const nextList = current.map((item) =>
    item.id === updatedItem.id ? updatedItem : item
  );
  await writeLocalAlerts(nextList);
  return updatedItem;
}

// DELETE
export async function deleteAlertService(id: string | number): Promise<string> {
  const resolvedUuid = await resolveUuidFromId(id);
  const numericId = uuidToNumericId(resolvedUuid);

  const { error } = await supabase
    .from(TABLE_NAME)
    .delete()
    .eq('id', resolvedUuid);

  if (error) {
    throw new Error(error.message);
  }

  const current = await readLocalAlerts();
  const filtered = current.filter((item) => item.id !== resolvedUuid);
  await writeLocalAlerts(filtered);
  return String(numericId);
}