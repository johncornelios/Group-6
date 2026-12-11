import { EmergencyReport } from "./emergencyReportService";
import { supabase } from "./supabase";

export async function getEmergencyReports(): Promise<EmergencyReport[]> {
  console.log("Fetching emergency reports from Supabase...");

  const { data, error } = await supabase
    .from("emergency_reports")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("SUPABASE FETCH ERROR:", error.message);
    throw error;
  }

  console.log("SUPABASE FETCH SUCCESS:", data);
  return (data ?? []) as EmergencyReport[];
}
