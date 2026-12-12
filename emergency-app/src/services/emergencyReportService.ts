import { supabase } from "./supabase";

export type EvidenceItem = Record<string, unknown>;

export interface EmergencyReport {
  id: string;
  user_name: string;
  status: string;
  location: any;
  notes: string | null;
  contacts: any[];
  evidence?: EvidenceItem[];
  created_at: string;
}

export interface NewEmergencyReport {
  user_name: string;
  status?: string;
  location?: any;
  notes?: string;
  contacts?: any[];
  evidence?: EvidenceItem[];
}

// CREATE: Save an emergency report
export async function createEmergencyReport(
  report: NewEmergencyReport
): Promise<EmergencyReport> {
  const { data, error } = await supabase
    .from("emergency_reports")
    .insert({
      user_name: report.user_name,
      status: report.status ?? "Pending",
      location: report.location ?? null,
      notes: report.notes ?? "",
      contacts: report.contacts ?? [],
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as EmergencyReport;
}

// READ: Get all emergency reports
export async function getEmergencyReports():
  Promise<EmergencyReport[]> {
  const { data, error } = await supabase
    .from("emergency_reports")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as EmergencyReport[];
}

// UPDATE: Change emergency report status
export async function updateReportStatus(
  id: string,
  status: string
): Promise<EmergencyReport> {
  const { data, error } = await supabase
    .from("emergency_reports")
    .update({ status })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as EmergencyReport;
}

// DELETE: Remove an emergency report
export async function deleteEmergencyReport(
  id: string
): Promise<void> {
  const { error } = await supabase
    .from("emergency_reports")
    .delete()
    .eq("id", id);

  if (error) {
    throw error;
  }
}


export async function testSupabaseConnection() {
  const { data, error } = await supabase
    .from("emergency_reports")
    .select("id")
    .limit(1);

  if (error) {
    throw error;
  }

  return data;
}