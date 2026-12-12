import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { getActivityLogs, type ActivityRow } from "../services/activityLog";

function summarize(details: Record<string, unknown> | null) {
  if (!details) return "";
  return Object.entries(details)
    .filter(([, v]) => v !== null && v !== undefined)
    .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`)
    .join("  •  ");
}

export default function ActivityLog() {
  const [rows, setRows] = useState<ActivityRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRows(await getActivityLogs(50));
    } catch (e: any) {
      setError(e?.message ?? "Could not load activity");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>🕘 Activity Log ({rows.length})</Text>
        {loading ? (
          <ActivityIndicator size="small" color="#B91C1C" />
        ) : (
          <TouchableOpacity onPress={load}>
            <Text style={styles.refresh}>Refresh</Text>
          </TouchableOpacity>
        )}
      </View>

      {!!error && <Text style={styles.error}>{error}</Text>}
      {rows.length === 0 && !loading && !error && (
        <Text style={styles.muted}>No activity recorded yet.</Text>
      )}

      {rows.map((r) => (
        <View key={r.id} style={styles.row}>
          <Text style={styles.action}>{r.action.replace(/_/g, " ")}</Text>
          <Text style={styles.meta}>
            {new Date(r.created_at).toLocaleString()}
            {r.user_name ? `  •  ${r.user_name}` : ""}
          </Text>
          {!!summarize(r.details) && <Text style={styles.details}>{summarize(r.details)}</Text>}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginHorizontal: 20, marginTop: 10, padding: 14, backgroundColor: "#FFFFFF", borderRadius: 12 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 15, fontWeight: "bold", color: "#111827" },
  refresh: { color: "#B91C1C", fontWeight: "bold", fontSize: 12 },
  muted: { color: "#6B7280", fontSize: 12, marginTop: 8 },
  error: { color: "#991B1B", fontSize: 12, marginTop: 8 },
  row: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: "#E5E7EB" },
  action: { color: "#111827", fontWeight: "600", fontSize: 13, textTransform: "capitalize" },
  meta: { color: "#6B7280", fontSize: 11, marginTop: 2 },
  details: { color: "#374151", fontSize: 11, marginTop: 3 },
});