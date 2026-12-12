import React, { useEffect } from "react";
import { Platform, StyleSheet, Switch, Text, TouchableOpacity, View } from "react-native";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../store";
import { syncQueue } from "../store/emergencyActions";


type Props = {
  autoDetect: boolean;
  onToggleAutoDetect: (value: boolean) => void;
};

export default function SyncStatusBar({ autoDetect, onToggleAutoDetect }: Props) {
  const dispatch = useDispatch<AppDispatch>();
  const pending = useSelector((s: RootState) => s.emergency.pending);

  // useEffect: sync on open, then every 30 seconds
  useEffect(() => {
    dispatch(syncQueue());
    const id = setInterval(() => dispatch(syncQueue()), 30000);
    return () => clearInterval(id);
  }, [dispatch]);

  return (
    <View style={styles.wrap}>
      {pending > 0 ? (
        <View style={styles.pendingBox}>
          <Text style={styles.pendingText}>
            {pending} report(s) saved on this device, waiting to sync.
          </Text>
          <TouchableOpacity onPress={() => dispatch(syncQueue())}>
            <Text style={styles.syncNow}>Sync now</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <Text style={styles.synced}>All reports are synced.</Text>
      )}

      <View style={styles.toggleRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.toggleTitle}>Auto-detect sudden impact</Text>
          <Text style={styles.toggleSub}>
            Opens the SOS confirmation if a strong impact is detected.
          </Text>
        </View>
        <Switch value={autoDetect} onValueChange={onToggleAutoDetect} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 12 },
  pendingBox: {
    backgroundColor: "#FEF3C7",
    borderRadius: 10,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  pendingText: { color: "#92400E", fontSize: 12, flex: 1 },
  syncNow: { color: "#B91C1C", fontWeight: "bold", fontSize: 12 },
  synced: { color: "#6B7280", fontSize: 11, textAlign: "center" },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 12,
    marginTop: 10,
    gap: 10,
  },
  toggleTitle: { fontWeight: "600", fontSize: 13, color: "#111827" },
  toggleSub: { color: "#6B7280", fontSize: 11, marginTop: 2 },
});