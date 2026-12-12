import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import React, { useState } from "react";
import { ActivityIndicator, Image, Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";

export type EvidenceItem = {
  uri: string;
  captured_at: string;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
};

const captureEvidence = async (): Promise<EvidenceItem | null> => {
  const cameraPermission = await ImagePicker.requestCameraPermissionsAsync();
  if (!cameraPermission.granted) {
    throw new Error("Camera permission is required to capture evidence");
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    quality: 0.8,
  });

  if (result.canceled || !result.assets[0]) return null;

  const item: EvidenceItem = {
    uri: result.assets[0].uri,
    captured_at: new Date().toISOString(),
  };

  const locationPermission = await Location.requestForegroundPermissionsAsync();
  if (locationPermission.granted) {
    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    item.latitude = position.coords.latitude;
    item.longitude = position.coords.longitude;
    item.accuracy = position.coords.accuracy ?? undefined;
  }

  return item;
};

type Props = {
  evidence: EvidenceItem[];
  onChange: (items: EvidenceItem[]) => void;
};

export default function EvidenceCapture({ evidence, onChange }: Props) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const capture = async () => {
    setBusy(true);
    setErr(null);
    try {
      const item = await captureEvidence();
      if (item) onChange([...evidence, item]);
    } catch (e: any) {
      setErr(e?.message ?? "Could not capture evidence");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>📷 Evidence ({evidence.length})</Text>
        {busy && <ActivityIndicator size="small" color="#B91C1C" />}
      </View>

      {!!err && <Text style={styles.error}>{err}</Text>}

      <TouchableOpacity style={styles.btn} onPress={capture} disabled={busy}>
        <Text style={styles.btnText}>Capture evidence</Text>
      </TouchableOpacity>

      {evidence.map((e, i) => {
        const hasLoc = e.latitude != null && e.longitude != null;
        return (
          <View key={e.captured_at + i} style={styles.item}>
            <Image source={{ uri: e.uri }} style={styles.thumb} />
            <View style={{ flex: 1 }}>
              <Text style={styles.meta}>{new Date(e.captured_at).toLocaleTimeString()}</Text>
              <Text style={styles.meta}>
                {hasLoc
                  ? `📍 ${e.latitude!.toFixed(5)}, ${e.longitude!.toFixed(5)}` +
                    (e.accuracy ? ` (±${Math.round(e.accuracy)}m)` : "")
                  : "📍 Location not available"}
              </Text>
              {hasLoc && (
                <TouchableOpacity
                  onPress={() =>
                    Linking.openURL(`https://www.google.com/maps?q=${e.latitude},${e.longitude}`)
                  }
                >
                  <Text style={styles.link}>Open in Maps</Text>
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity onPress={() => onChange(evidence.filter((_, idx) => idx !== i))}>
              <Text style={styles.remove}>Remove</Text>
            </TouchableOpacity>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: 10, backgroundColor: "#FFFFFF", borderRadius: 10, borderWidth: 1, borderColor: "#E5E7EB", padding: 12 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontWeight: "600", fontSize: 13, color: "#111827" },
  error: { color: "#991B1B", fontSize: 12, marginTop: 6 },
  btn: { marginTop: 8, backgroundColor: "#B91C1C", borderRadius: 8, paddingVertical: 10, alignItems: "center" },
  btnText: { color: "#FFFFFF", fontWeight: "bold", fontSize: 13 },
  item: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10 },
  thumb: { width: 56, height: 56, borderRadius: 8, backgroundColor: "#E5E7EB" },
  meta: { color: "#374151", fontSize: 11 },
  link: { color: "#1D4ED8", fontWeight: "bold", fontSize: 11, marginTop: 2 },
  remove: { color: "#B91C1C", fontWeight: "bold", fontSize: 11 },
});