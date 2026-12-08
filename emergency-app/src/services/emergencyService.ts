import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';
import { resolvePlaceNameFromCoords } from './deviceHelpers';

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

function idToNumeric(rawId: string | number): number {
  if (typeof rawId === 'number' && Number.isFinite(rawId)) return rawId;
  const str = String(rawId).trim();
  const asNum = Number(str);
  if (Number.isFinite(asNum) && asNum > 0) return asNum;

  const hex = str.replace(/[^a-fA-F0-9]/g, '').slice(0, 8);
  const parsedHex = parseInt(hex || '0', 16);
  if (Number.isFinite(parsedHex) && parsedHex > 0) return parsedHex;

  return Math.floor(Date.now() % 1000000000);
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

async function saveIdMapping(dbId: string): Promise<number> {
  const numId = idToNumeric(dbId);
  try {
    const current = await readIdMap();
    current[numId] = dbId;
    await AsyncStorage.setItem(ID_MAP_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage error
  }
  return numId;
}

async function resolveDbId(id: string | number): Promise<string | number> {
  const str = String(id).trim();
  const num = Number(str);
  if (Number.isFinite(num) && String(num) === str && num > 0) {
    const map = await readIdMap();
    if (map[num]) return map[num];
    return num;
  }
  const parsedNum = idToNumeric(str);
  const map = await readIdMap();
  if (map[parsedNum]) return map[parsedNum];
  return str;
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
  return 'Current Location';
}

async function normalizeToPlaceName(rawLocation: string): Promise<string> {
  const trimmed = (rawLocation || '').trim();
  if (!trimmed) return 'Current Location';

  const gpsMatch = trimmed.match(
    /GPS\s*\(\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*\)/i
  );
  if (gpsMatch && gpsMatch[1] && gpsMatch[2]) {
    const lat = Number(gpsMatch[1]);
    const lng = Number(gpsMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      const resolved = await resolvePlaceNameFromCoords(lat, lng);
      if (resolved) return resolved;
    }
    return trimmed;
  }

  return trimmed;
}

function extractAlertType(rawLabel: string, explicitType?: string): string {
  if (explicitType && explicitType.trim().length > 0) {
    return explicitType.trim();
  }
  const match = rawLabel.match(/^\[([^\]]+)\]\s*(.*)$/);
  if (match && match[1]) return match[1].trim();
  return 'SOS Emergency';
}

function formatLocationWithType(alertType: string, locLabel: string): string {
  const cleanType = (alertType || 'SOS Emergency').trim();
  const cleanLoc = (locLabel || 'Current Location').trim();
  if (cleanLoc.startsWith('[')) return cleanLoc;
  return `[${cleanType}] ${cleanLoc}`;
}

function normalizeRow(raw: Record<string, unknown>): EmergencyAlertItem {
  const rawIdStr = String(raw.id ?? Date.now());
  void saveIdMapping(rawIdStr);

  const nowIso = new Date().toISOString();
  const createdAtStr =
    typeof raw.created_at === 'string' && raw.created_at.length > 0
      ? raw.created_at
      : typeof raw.createdAt === 'string' && raw.createdAt.length > 0
      ? raw.createdAt
      : nowIso;

  const combinedLoc =
    typeof raw.location_label === 'string' && raw.location_label.trim().length > 0
      ? raw.location_label.trim()
      : typeof raw.location === 'string' && raw.location.trim().length > 0
      ? raw.location.trim()
      : 'Current Location';

  const alertType = extractAlertType(
    combinedLoc,
    typeof raw.alert_type === 'string' ? raw.alert_type : undefined
  );

  const cleanLocation =
    combinedLoc.replace(/^\[[^\]]+\]\s*/, '').trim() || combinedLoc;

  const mag =
    typeof raw.sensor_magnitude === 'number' ? raw.sensor_magnitude : 1;
  const motion = Boolean(raw.motion_alert);

  return {
    id: rawIdStr,
    userName:
      typeof raw.user_name === 'string' && raw.user_name.trim().length > 0
        ? raw.user_name.trim()
        : typeof raw.userName === 'string' && raw.userName.trim().length > 0
        ? raw.userName.trim()
        : 'Responder',
    alert_type: alertType,
    location: cleanLocation,
    latitude: typeof raw.latitude === 'number' ? raw.latitude : null,
    longitude: typeof raw.longitude === 'number' ? raw.longitude : null,
    label: combinedLoc,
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
        : null,
    status:
      typeof raw.status === 'string' && raw.status.trim().length > 0
        ? raw.status.trim()
        : 'EMERGENCY',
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
    return parsed.map((row) => normalizeRow(row as Record<string, unknown>));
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
      ? data.map((row) => normalizeRow(row as Record<string, unknown>))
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
  const userName = (payload.userName || 'Responder').trim();
  const alertType = (payload.alert_type || 'SOS Emergency').trim();
  const extractedLoc = extractLocationLabel(payload.location, payload.label);
  const rawLoc = await normalizeToPlaceName(extractedLoc);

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
  const combinedLabel = formatLocationWithType(alertType, rawLoc);
  const sensorMag =
    typeof payload.sensor?.magnitude === 'number' ? payload.sensor.magnitude : 1;
  const motionAlert = Boolean(payload.sensor?.motionAlert);
  const evidenceUri = payload.evidenceUri ?? null;

  const fullRow: Record<string, unknown> = {
    user_name: userName,
    status: statusVal,
    latitude: lat,
    longitude: lng,
    location_label: combinedLabel,
    sensor_magnitude: sensorMag,
    motion_alert: motionAlert,
    evidence_uri: evidenceUri,
    created_at: createdAt,
  };

  let { data, error } = await supabase
    .from(TABLE_NAME)
    .insert([fullRow])
    .select()
    .single();

  if (error) {
    const legacyRow: Record<string, unknown> = {
      alert_type: alertType,
      location: rawLoc,
      status: statusVal,
      created_at: createdAt,
    };
    const retry = await supabase
      .from(TABLE_NAME)
      .insert([legacyRow])
      .select()
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) {
    throw new Error(error?.message || 'Failed to save alert in Supabase.');
  }

  const savedItem = normalizeRow(data as Record<string, unknown>);
  const current = await readLocalAlerts();
  await writeLocalAlerts([savedItem, ...current]);
  return savedItem;
}

// UPDATE
export async function updateAlertService(
  payload: UpdateAlertPayload
): Promise<EmergencyAlertItem> {
  const dbId = await resolveDbId(payload.id);
  const current = await readLocalAlerts();
  const existing = current.find(
    (item) =>
      String(item.id) === String(dbId) ||
      idToNumeric(item.id) === Number(payload.id)
  );

  const nextUserName = (
    payload.userName ??
    existing?.userName ??
    'Responder'
  ).trim();
  const nextAlertType = (
    payload.alert_type ??
    existing?.alert_type ??
    'SOS Emergency'
  ).trim();
  const extractedNextLoc = extractLocationLabel(
    payload.location ?? existing?.location,
    payload.label ?? existing?.label
  );
  const nextRawLoc = await normalizeToPlaceName(extractedNextLoc);
  const nextStatus = (
    payload.status ??
    existing?.status ??
    'EMERGENCY'
  ).trim();
  const combinedLabel = formatLocationWithType(nextAlertType, nextRawLoc);

  let { data, error } = await supabase
    .from(TABLE_NAME)
    .update({
      user_name: nextUserName,
      status: nextStatus,
      location_label: combinedLabel,
    })
    .eq('id', dbId)
    .select()
    .single();

  if (error) {
    const retry = await supabase
      .from(TABLE_NAME)
      .update({
        alert_type: nextAlertType,
        location: nextRawLoc,
        status: nextStatus,
      })
      .eq('id', dbId)
      .select()
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) {
    throw new Error(error?.message || 'Failed to update alert in Supabase.');
  }

  const updatedItem = normalizeRow(data as Record<string, unknown>);
  const nextList = current.map((item) =>
    item.id === updatedItem.id ? updatedItem : item
  );
  await writeLocalAlerts(nextList);
  return updatedItem;
}

// DELETE
export async function deleteAlertService(id: string | number): Promise<string> {
  const dbId = await resolveDbId(id);
  const numericId = idToNumeric(String(dbId));

  const { error } = await supabase.from(TABLE_NAME).delete().eq('id', dbId);

  if (error) {
    throw new Error(error.message);
  }

  const current = await readLocalAlerts();
  const filtered = current.filter((item) => item.id !== String(dbId));
  await writeLocalAlerts(filtered);
  return String(numericId);
}