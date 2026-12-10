
import { supabase } from "./supabase";

export type CloudIncident = {
  id: string;
  user_id: string;
  photo_path: string | null;
  description: string;
  occurred_at: string;
  latitude: number | null;
  longitude: number | null;
  location_name: string;
  status: string;
  created_at: string;
};

export type NewIncident = {
  description: string;
  photo_path?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  location_name?: string;
  status?: string;
};

export async function ensureAnonymousSession() {
  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();

  if (sessionError) throw sessionError;

  if (sessionData.session) {
    return sessionData.session;
  }

  const { data, error } =
    await supabase.auth.signInAnonymously();

  if (error) throw error;

  if (!data.session) {
    throw new Error("Unable to create an anonymous session.");
  }

  return data.session;
}

export async function getCloudIncidents(): Promise<CloudIncident[]> {
  await ensureAnonymousSession();

  const { data, error } = await supabase
    .from("incidents")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data ?? []) as CloudIncident[];
}

export async function createCloudIncident(
  incident: NewIncident
): Promise<CloudIncident> {
  await ensureAnonymousSession();

  const { data, error } = await supabase
    .from("incidents")
    .insert({
      description: incident.description,
      photo_path: incident.photo_path ?? null,
      latitude: incident.latitude ?? null,
      longitude: incident.longitude ?? null,
      location_name: incident.location_name ?? "Location unavailable",
      status: incident.status ?? "Reported",
    })
    .select()
    .single();

  if (error) throw error;

  return data as CloudIncident;
}

export async function updateCloudIncidentStatus(
  id: string,
  status: string
): Promise<CloudIncident> {
  await ensureAnonymousSession();

  const { data, error } = await supabase
    .from("incidents")
    .update({ status })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;

  return data as CloudIncident;
}

export async function deleteCloudIncident(id: string): Promise<void> {
  await ensureAnonymousSession();

  const { error } = await supabase
    .from("incidents")
    .delete()
    .eq("id", id);

  if (error) throw error;
}
