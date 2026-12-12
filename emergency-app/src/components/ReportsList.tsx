import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../store";
import { deleteReport, fetchReports, updateStatus } from "../store/emergencyActions";

const STATUSES = ["Pending", "Responded", "Resolved"];
const STATUS_COLORS: Record<string, string> = {
  Pending: "#B45309",
  Responded: "#1D4ED8",
  Resolved: "#15803D",
};

export default function ReportsList() {
  const dispatch = useDispatch<AppDispatch>();
  const { reports, loading, error } = useSelector((s: RootState) => s.emergency);
  const [expandedId, setExpandedId] = useState<string | null>(null); // useState

  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>🚨 Emergency Reports ({reports.length})</Text>
        {loading && <ActivityIndicator size="small" color="#B91C1C" />}
      </View>

      {!!error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={() => dispatch(fetchReports())}>
            <Text style={styles.retry}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {reports.length === 0 && !loading && !error && (
        <Text style={styles.muted}>No emergency reports yet.</Text>
      )}

      {reports.map((r) => {
        const open = expandedId === r.id;
        const lat = r.location?.latitude;
        const lng = r.location?.longitude;
        const contactCount = Array.isArray(r.contacts) ? r.contacts.length : 0;
        const evidence = Array.isArray(r.evidence) ? r.evidence : [];

        return (
          <View key={r.id} style={styles.row}>
            <TouchableOpacity onPress={() => setExpandedId(open ? null : r.id)}>
              <View style={styles.rowTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{r.user_name}</Text>
                  <Text style={styles.meta}>
                    {new Date(r.created_at).toLocaleString()}
                    {evidence.length > 0 ? `  •  📷 ${evidence.length}` : ""}
                  </Text>
                </View>
                <Text style={[styles.badge, { color: STATUS_COLORS[r.status] ?? "#374151" }]}>
                  {r.status}
                </Text>
              </View>
            </TouchableOpacity>

            {open && (
              <View style={styles.details}>
                <Text style={styles.detailText}>Notes: {r.notes || "None"}</Text>
                <Text style={styles.detailText}>
                  Location:{" "}
                  {typeof lat === "number" && typeof lng === "number"
                    ? `${lat.toFixed(5)}, ${lng.toFixed(5)}`
                    : "Not available"}
                </Text>
                <Text style={styles.detailText}>Emergency contacts: {contactCount}</Text>

                {typeof lat === "number" && typeof lng === "number" && (
                  <TouchableOpacity
                    onPress={() =>
                      Linking.openURL(`https://www.google.com/maps?q=${lat},${lng}`)
                    }
                  >
                    <Text style={styles.mapLink}>Open in Maps</Text>
                  </TouchableOpacity>
                )}

                {evidence.length > 0 && (
                  <View style={{ marginTop: 8 }}>
                    <Text style={styles.detailLabel}>Evidence ({evidence.length})</Text>
                    {evidence.map((e, i) => (
                      <View key={i} style={styles.evRow}>
                        <Image
                          source={typeof e.uri === "string" ? { uri: e.uri } : undefined}
                          style={styles.evThumb}
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.detailText}>
                            {typeof e.latitude === "number" && typeof e.longitude === "number"
                              ? `📍 ${e.latitude.toFixed(5)}, ${e.longitude.toFixed(5)}`
                              : "📍 No location"}
                          </Text>
                          <Text style={styles.meta}>
                            {typeof e.captured_at === "string" ||
                            typeof e.captured_at === "number"
                              ? new Date(e.captured_at).toLocaleTimeString()
                              : "Unknown time"}
                          </Text>
                          {e.latitude != null && e.longitude != null && (
                            <TouchableOpacity
                              onPress={() =>
                                Linking.openURL(
                                  `https://www.google.com/maps?q=${e.latitude},${e.longitude}`
                                )
                              }
                            >
                              <Text style={styles.mapLink}>Open in Maps</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    ))}
                  </View>
                )}

                <Text style={styles.detailLabel}>Update status</Text>
                <View style={styles.statusRow}>
                  {STATUSES.map((s) => (
                    <TouchableOpacity
                      key={s}
                      style={[styles.statusBtn, r.status === s && styles.statusBtnActive]}
                      onPress={() => r.status !== s && dispatch(updateStatus(r.id, s))}
                    >
                      <Text
                        style={[styles.statusBtnText, r.status === s && styles.statusBtnTextActive]}
                      >
                        {s}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TouchableOpacity onPress={() => dispatch(deleteReport(r.id))}>
                  <Text style={styles.delete}>Delete report</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    marginHorizontal: 20,
    marginTop: 10,
    padding: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
  },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 15, fontWeight: "bold", color: "#111827" },
  muted: { color: "#6B7280", fontSize: 12, marginTop: 8 },
  errorBox: { backgroundColor: "#FEE2E2", borderRadius: 8, padding: 10, marginTop: 8 },
  errorText: { color: "#991B1B", fontSize: 12 },
  retry: { color: "#B91C1C", fontWeight: "bold", marginTop: 6 },
  row: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: "#E5E7EB" },
  rowTop: { flexDirection: "row", alignItems: "center" },
  name: { color: "#111827", fontWeight: "600" },
  meta: { color: "#6B7280", fontSize: 12, marginTop: 2 },
  badge: { fontWeight: "bold", fontSize: 12 },
  details: { marginTop: 10, backgroundColor: "#F9FAFB", borderRadius: 8, padding: 10 },
  detailText: { color: "#374151", fontSize: 12, marginTop: 3 },
  detailLabel: { color: "#6B7280", fontSize: 11, fontWeight: "bold", marginTop: 10 },
  mapLink: { color: "#1D4ED8", fontWeight: "bold", fontSize: 12, marginTop: 8 },
  evRow: { flexDirection: "row", gap: 8, marginTop: 6, alignItems: "center" },
  evThumb: { width: 48, height: 48, borderRadius: 6, backgroundColor: "#E5E7EB" },
  statusRow: { flexDirection: "row", gap: 6, marginTop: 6 },
  statusBtn: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  statusBtnActive: { backgroundColor: "#B91C1C", borderColor: "#B91C1C" },
  statusBtnText: { fontSize: 12, color: "#374151" },
  statusBtnTextActive: { color: "#FFFFFF", fontWeight: "bold" },
  delete: { color: "#B91C1C", fontWeight: "bold", fontSize: 12, marginTop: 12 },
});