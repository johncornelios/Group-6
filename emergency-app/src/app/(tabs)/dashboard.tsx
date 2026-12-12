import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../../store";
import { createReport, fetchReports } from "../../store/emergencyActions";
import SyncStatusBar from "../../components/SyncStatusBar";
import EvidenceCapture, { EvidenceItem } from "../../components/EvidenceCapture";
import { useImpactDetector } from "../../hooks/use-impact-detector";

type Contact = { id: string; name: string; phone: string };

const CONTACTS_KEY = "emergency_contacts";
const MAX_CONTACTS = 5;

async function getCurrentCoords() {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return null;
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
      accuracy: pos.coords.accuracy,
    };
  } catch {
    return null;
  }
}

export default function DashboardScreen() {
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const params = useLocalSearchParams<{ username?: string }>();
  const username =
    (Array.isArray(params.username) ? params.username[0] : params.username) ||
    "Guest";

  const emergency = useSelector((state: RootState) => state.emergency);

  // useState: local UI state
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contactModal, setContactModal] = useState(false);
  const [confirmModal, setConfirmModal] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [formError, setFormError] = useState("");
  const [locating, setLocating] = useState(false);
  const [pendingSos, setPendingSos] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [autoDetect, setAutoDetect] = useState(false);
const [evidence, setEvidence] = useState<EvidenceItem[]>([]);
useImpactDetector(autoDetect, () => setConfirmModal(true));

  // useEffect: load saved contacts and fetch reports from Supabase (via Saga)
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(CONTACTS_KEY);
        if (raw) setContacts(JSON.parse(raw));
      } catch {
        // ignore storage errors
      }
    })();
    dispatch(fetchReports());
  }, [dispatch]);

  // useEffect: show the result after the SOS report finishes saving
  useEffect(() => {
    if (pendingSos && !emergency.loading) {
      setPendingSos(false);
      if (emergency.error) {
        setBanner({ type: "error", text: "Could not save the report. " + emergency.error });
      } else if (emergency.lastQueued) {
        setBanner({
          type: "error",
          text: `Saved on this device. It will sync later. Reason: ${emergency.queueReason ?? "no connection"}`,
        });
      } else {
        setBanner({ type: "ok", text: "Emergency report saved. Help information was recorded." });
      }
    }
  }, [pendingSos, emergency.loading, emergency.error, emergency.lastQueued, emergency.queueReason]);

  const saveContacts = async (next: Contact[]) => {
    setContacts(next);
    try {
      await AsyncStorage.setItem(CONTACTS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const addContact = async () => {
    const cleanName = name.trim();
    const cleanPhone = phone.trim();

    if (!cleanName) return setFormError("Enter a name.");
    if (!/^[+0-9\s-]{7,}$/.test(cleanPhone))
      return setFormError("Enter a valid phone number.");
    if (contacts.length >= MAX_CONTACTS)
      return setFormError(`You can add up to ${MAX_CONTACTS} contacts.`);

    await saveContacts([
      ...contacts,
      { id: Date.now().toString(), name: cleanName, phone: cleanPhone },
    ]);
    setName("");
    setPhone("");
    setFormError("");
    setContactModal(false);
  };

  const removeContact = (id: string) =>
    saveContacts(contacts.filter((c) => c.id !== id));

  const sendSos = async () => {
    setConfirmModal(false);
    setBanner(null);
    setLocating(true);
    const coords = await getCurrentCoords();
    setLocating(false);

    dispatch(
      createReport({
        user_name: username,
        status: "Pending",
        location: coords,
        notes: coords
          ? "SOS button pressed"
          : "SOS button pressed (location unavailable)",
        contacts,
      })
    );
    setPendingSos(true);
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  const statusText = emergency.loading
    ? "Working..."
    : emergency.error
    ? "Connection problem"
    : "System ready";
  const statusColor = emergency.error
    ? "#DC2626"
    : emergency.loading
    ? "#F59E0B"
    : "#16A34A";

  const tiles = [
    { icon: "📍", title: "Location", bg: "#DBEAFE", route: "/location" },
    { icon: "📷", title: "Evidence", bg: "#FCE7F3", route: "/camera" },
    { icon: "📱", title: "Sensors", bg: "#FEF3C7", route: "/sensor" },
    { icon: "📁", title: "Records", bg: "#DCFCE7", route: "/records" },
  ];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.container}>
        {/* Header */}
        <TouchableOpacity style={styles.backButton} onPress={handleBack} accessibilityRole="button">
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>COMMUNITY RESPONSE</Text>
            <Text style={styles.title}>Welcome, {username}!</Text>
          </View>
          <View style={styles.statusPill}>
            <View style={[styles.dot, { backgroundColor: statusColor }]} />
            <Text style={[styles.statusText, { color: statusColor }]}>{statusText}</Text>
          </View>
        </View>

        {/* SOS (top, always visible first) */}
        <View style={styles.sosBox}>
          <TouchableOpacity
            style={[styles.sosButton, (locating || emergency.loading) && styles.disabled]}
            onPress={() => setConfirmModal(true)}
            disabled={locating || emergency.loading}
            accessibilityRole="button"
            accessibilityLabel="Emergency SOS"
          >
            {locating || emergency.loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.sosButtonText}>🚨 EMERGENCY SOS</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => Linking.openURL("tel:911")} accessibilityRole="link">
            <Text style={styles.callText}>
              In immediate danger? <Text style={styles.callLink}>Call 911</Text>
            </Text>
          </TouchableOpacity>
        </View>

        <SyncStatusBar autoDetect={autoDetect} onToggleAutoDetect={setAutoDetect} />

        {banner && (
          <TouchableOpacity
            onPress={() => setBanner(null)}
            style={[styles.banner, banner.type === "ok" ? styles.bannerOk : styles.bannerError]}
          >
            <Text style={banner.type === "ok" ? styles.bannerOkText : styles.bannerErrorText}>
              {banner.text} (tap to close)
            </Text>
          </TouchableOpacity>
        )}

        <EvidenceCapture evidence={evidence} onChange={setEvidence} />

        {/* Banner (gibilin) */}
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>Stay Safe & Prepared</Text>
          <Text style={styles.heroSub}>
            Your emergency tools and information are available below.
          </Text>
        </View>

        {/* Quick access */}
        <Text style={styles.section}>Quick Access</Text>
        <View style={styles.grid}>
          {tiles.map((t) => (
            <TouchableOpacity
              key={t.title}
              style={styles.tile}
              onPress={() => router.push(t.route as any)}
              accessibilityRole="button"
              accessibilityLabel={t.title}
            >
              <View style={[styles.tileIcon, { backgroundColor: t.bg }]}>
                <Text style={styles.tileEmoji}>{t.icon}</Text>
              </View>
              <Text style={styles.tileTitle}>{t.title}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Trusted people */}
        <Text style={styles.section}>Trusted People</Text>
        <Text style={styles.muted}>People you can contact during an emergency.</Text>

        <View style={styles.infoCard}>
          {contacts.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No contact added</Text>
              <Text style={styles.muted}>Add a family member, friend, or trusted person.</Text>
            </View>
          ) : (
            contacts.map((c) => (
              <View key={c.id} style={styles.contactRow}>
                <TouchableOpacity
                  style={{ flex: 1 }}
                  onPress={() => Linking.openURL(`tel:${c.phone}`)}
                >
                  <Text style={styles.contactName}>{c.name}</Text>
                  <Text style={styles.contactPhone}>📞 {c.phone}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => removeContact(c.id)}
                  accessibilityLabel={`Remove ${c.name}`}
                >
                  <Text style={styles.removeText}>Remove</Text>
                </TouchableOpacity>
              </View>
            ))
          )}

          <TouchableOpacity
            style={styles.addButton}
            onPress={() => {
              setFormError("");
              setContactModal(true);
            }}
            accessibilityRole="button"
          >
            <Text style={styles.addButtonText}>+ Add Emergency Contact</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.reminderText}>
          If you are in immediate danger, contact local emergency services.
        </Text>
      </View>

      {/* Confirm SOS modal */}
      <Modal
        visible={confirmModal}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmModal(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Send emergency alert?</Text>
            <Text style={styles.modalText}>
              This saves an emergency report with your current location to the cloud.
            </Text>
            <TouchableOpacity style={styles.sosButton} onPress={sendSos}>
              <Text style={styles.sosButtonText}>Yes, send alert</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelButton} onPress={() => setConfirmModal(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Add contact modal */}
      <Modal
        visible={contactModal}
        transparent
        animationType="fade"
        onRequestClose={() => setContactModal(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Add emergency contact</Text>
            <TextInput
              style={styles.input}
              placeholder="Name"
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={styles.input}
              placeholder="Phone number"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
            {!!formError && <Text style={styles.formError}>{formError}</Text>}
            <TouchableOpacity style={styles.addButton} onPress={addContact}>
              <Text style={styles.addButtonText}>Save contact</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelButton} onPress={() => setContactModal(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F8FAFC" },
  content: { padding: 18, paddingBottom: 40 },
  container: { width: "100%", maxWidth: 640, alignSelf: "center" },

  backButton: {
    alignSelf: "flex-start",
    backgroundColor: "#FFE2E2",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 14,
  },
  backText: { color: "#C5161D", fontWeight: "bold", fontSize: 14 },

  headerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  eyebrow: { color: "#B91C1C", fontSize: 11, fontWeight: "bold", letterSpacing: 0.5 },
  title: { fontSize: 22, fontWeight: "bold", color: "#111827", marginTop: 2 },
  statusPill: { flexDirection: "row", alignItems: "center", gap: 6 },
  statusText: { fontSize: 12, fontWeight: "600" },
  dot: { width: 9, height: 9, borderRadius: 5 },

  sosBox: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginTop: 14,
    alignItems: "center",
  },
  sosButton: {
    backgroundColor: "#DC2626",
    paddingVertical: 22,
    borderRadius: 10,
    width: "100%",
    alignItems: "center",
  },
  sosButtonText: { color: "#FFFFFF", fontWeight: "bold", fontSize: 17 },
  disabled: { opacity: 0.6 },
  callText: { color: "#B91C1C", fontSize: 12, marginTop: 12 },
  callLink: { fontWeight: "bold", textDecorationLine: "underline" },

  banner: { padding: 12, borderRadius: 10, marginTop: 12, borderWidth: 1 },
  bannerOk: { backgroundColor: "#DCFCE7", borderColor: "#86EFAC" },
  bannerError: { backgroundColor: "#FEE2E2", borderColor: "#FCA5A5" },
  bannerOkText: { color: "#166534", fontSize: 13 },
  bannerErrorText: { color: "#991B1B", fontSize: 13 },

  hero: { backgroundColor: "#B91C1C", padding: 16, borderRadius: 14, marginTop: 12 },
  heroTitle: { color: "#FFFFFF", fontWeight: "bold", fontSize: 15 },
  heroSub: { color: "#FEE2E2", fontSize: 12, marginTop: 4 },

  section: { fontSize: 16, fontWeight: "bold", color: "#111827", marginTop: 22 },
  muted: { color: "#6B7280", fontSize: 12, lineHeight: 18, marginTop: 2 },

  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 10 },
  tile: {
    flexBasis: "47%",
    flexGrow: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  tileIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  tileEmoji: { fontSize: 18 },
  tileTitle: { fontWeight: "600", fontSize: 14, color: "#111827" },

  infoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    marginTop: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  emptyBox: { backgroundColor: "#F9FAFB", borderRadius: 10, padding: 14 },
  emptyTitle: { fontWeight: "bold", color: "#111827", fontSize: 13 },

  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  contactName: { fontWeight: "bold", color: "#111827", fontSize: 14 },
  contactPhone: { color: "#374151", fontSize: 12, marginTop: 2 },
  removeText: { color: "#B91C1C", fontWeight: "bold", fontSize: 12 },

  addButton: {
    backgroundColor: "#B91C1C",
    paddingVertical: 14,
    borderRadius: 8,
    marginTop: 10,
    alignItems: "center",
  },
  addButtonText: { color: "#FFFFFF", fontWeight: "bold", fontSize: 13 },

  reminderText: { color: "#6B7280", fontSize: 11, textAlign: "center", marginTop: 18 },

  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  modal: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 20, width: "100%", maxWidth: 420 },
  modalTitle: { fontSize: 18, fontWeight: "bold", color: "#111827" },
  modalText: { color: "#6B7280", fontSize: 13, marginTop: 8, marginBottom: 14, lineHeight: 19 },
  input: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
    fontSize: 14,
  },
  formError: { color: "#DC2626", fontSize: 12, marginTop: 8 },
  cancelButton: { paddingVertical: 12, alignItems: "center", marginTop: 6 },
  cancelText: { color: "#6B7280", fontWeight: "bold" },
});