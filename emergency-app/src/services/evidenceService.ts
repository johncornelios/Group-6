import { ensureAnonymousSession, supabase } from "./supabase";

const BUCKET = "incident-evidence";

export type CloudEvidence = {
  id: string;
  photoUrl: string;
  capturedAt: string;
};

export async function uploadEvidenceToSupabase(record: {
  id: string;
  uri: string;
  capturedAt: string | null;
}): Promise<void> {
  if (!supabase) throw new Error("Supabase is not configured. Add your project credentials first.");

  const ownerId = await ensureAnonymousSession();
  const response = await fetch(record.uri);
  if (!response.ok) throw new Error("Unable to read the captured photo for upload.");
  const file = await response.blob();
  const path = `${ownerId}/${record.id}.jpg`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type || "image/jpeg", upsert: true });
  if (uploadError) throw uploadError;

  const { error: insertError } = await supabase.from("incidents").upsert({
    id: record.id,
    owner_id: ownerId,
    photo_path: path,
    captured_at: record.capturedAt,
  });

  if (insertError) {
    await supabase.storage.from(BUCKET).remove([path]);
    throw insertError;
  }
}

export async function getCloudEvidence(): Promise<CloudEvidence[]> {
  if (!supabase) throw new Error("Supabase is not configured. Add your project credentials first.");
  const ownerId = await ensureAnonymousSession();
  const { data, error } = await supabase
    .from("incidents")
    .select("id, photo_path, captured_at")
    .eq("owner_id", ownerId)
    .order("captured_at", { ascending: false });
  if (error) throw error;

  const records: CloudEvidence[] = [];
  for (const row of data ?? []) {
    const { data: signed, error: signedError } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(row.photo_path, 60 * 60);
    if (signedError) throw signedError;
    records.push({ id: row.id, photoUrl: signed.signedUrl, capturedAt: row.captured_at });
  }
  return records;
}

export async function deleteCloudEvidence(id: string): Promise<void> {
  if (!supabase) throw new Error("Supabase is not configured. Add your project credentials first.");
  const ownerId = await ensureAnonymousSession();
  const { data, error } = await supabase
    .from("incidents")
    .select("photo_path")
    .eq("id", id)
    .eq("owner_id", ownerId)
    .single();
  if (error) throw error;
  const { error: deleteRowError } = await supabase
    .from("incidents")
    .delete()
    .eq("id", id)
    .eq("owner_id", ownerId);
  if (deleteRowError) throw deleteRowError;
  const { error: deleteFileError } = await supabase.storage.from(BUCKET).remove([data.photo_path]);
  if (deleteFileError) throw deleteFileError;
}
