import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { supabase } from "./supabase"; // <- adjust path

export type EvidenceItem = {
  uri: string; // local uri before upload, public url after
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  captured_at: string;
};

async function getFix(): Promise<Location.LocationObject | null> {
  const perm = await Location.requestForegroundPermissionsAsync();
  if (perm.status !== "granted") return null;
  try {
    return await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
  } catch {
    return await Location.getLastKnownPositionAsync();
  }
}

// Opens the camera and gets GPS at the same time, so the fix is from the scene
export async function captureEvidence(): Promise<EvidenceItem | null> {
  const cam = await ImagePicker.requestCameraPermissionsAsync();
  if (cam.status !== "granted") throw new Error("Camera permission denied");

  const fixPromise = getFix();
  const result = await ImagePicker.launchCameraAsync({ quality: 0.6 });
  if (result.canceled) return null;

  const fix = await fixPromise;
  return {
    uri: result.assets[0].uri,
    latitude: fix?.coords.latitude ?? null,
    longitude: fix?.coords.longitude ?? null,
    accuracy: fix?.coords.accuracy ?? null,
    captured_at: new Date().toISOString(),
  };
}

// Uploads local photos to Supabase Storage and returns items with public urls
export async function uploadEvidence(items: EvidenceItem[]): Promise<EvidenceItem[]> {
  const out: EvidenceItem[] = [];
  for (const item of items) {
    if (item.uri.startsWith("http")) {
      out.push(item);
      continue;
    }
    const buf = await (await fetch(item.uri)).arrayBuffer();
    const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;
    const { error } = await supabase.storage
      .from("evidence")
      .upload(path, buf, { contentType: "image/jpeg" });
    if (error) throw new Error(error.message);
    const { data } = supabase.storage.from("evidence").getPublicUrl(path);
    out.push({ ...item, uri: data.publicUrl });
  }
  return out;
}