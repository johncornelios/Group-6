import React, { useState, useEffect, useRef } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Alert,
  Linking,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../store';
import {
  fetchAlertsRequest,
  createAlertRequest,
  updateAlertRequest,
  deleteAlertRequest,
} from '../store/emergencySlice';
import { EmergencyAlert } from '../types/emergency';
import {
  getCurrentLocationLabel,
  buildGoogleLocationUrl,
  openGoogleLocation,
  capturePhotoEvidence,
  callEmergencyContact,
  smsEmergencyContact,
  subscribeMotionSensor,
  SensorReading,
} from '../services/deviceHelpers';

interface TrustedContactItem {
  id: string;
  name: string;
  phone: string;
  relationship: string;
}

type AlertRowWithReporter = EmergencyAlert & {
  userName?: string;
  user_name?: string;
};

function formatAlertDate(createdAt?: string | number | Date | null): string {
  if (!createdAt) return new Date().toLocaleString();
  const d = new Date(createdAt);
  return Number.isNaN(d.getTime())
    ? new Date().toLocaleString()
    : d.toLocaleString();
}

export default function EmergencyDashboardScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ userName?: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const { alerts, loading, submitting, error } = useSelector(
    (state: RootState) => state.alertsState
  );

  const displayName = (params.userName || '').trim() || 'Josh Lee';

  const [alertType, setAlertType] = useState('SOS Emergency');
  const [placeInput, setPlaceInput] = useState('');
  const [loadingPlace, setLoadingPlace] = useState(false);
  const [permissionInfo, setPermissionInfo] = useState('Checking permission...');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [statusText, setStatusText] = useState('EMERGENCY');
  const [editingId, setEditingId] = useState<string | number | null>(null);

  const [showAddContact, setShowAddContact] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactRelation, setContactRelation] = useState('Family / Responder');
  const [trustedContacts, setTrustedContacts] = useState<TrustedContactItem[]>([]);

  const [sensorReading, setSensorReading] = useState<SensorReading>({
    x: 0,
    y: 0,
    z: 1,
    magnitude: 1,
    motionAlert: false,
    gyroMagnitude: 0,
    sensorAvailable: true,
  });

  const handleFetchPlace = async () => {
    setLoadingPlace(true);
    const res = await getCurrentLocationLabel();
    if (res.label) {
      setPlaceInput(res.label);
    }
    setPermissionInfo(
      res.fallbackUsed
        ? `Manual place ready (${res.permissionStatus})`
        : `GPS detected (${res.permissionStatus})`
    );
    setLoadingPlace(false);
  };

  const handleCapturePhoto = async () => {
    const uri = await capturePhotoEvidence();
    if (uri) setPhotoUri(uri);
  };

  useEffect(() => {
    dispatch(fetchAlertsRequest());
    void handleFetchPlace();
  }, [dispatch]);

  useEffect(() => {
    const unsubscribe = subscribeMotionSensor(setSensorReading);
    return unsubscribe;
  }, []);

  const handleAddContact = () => {
    if (!contactName.trim() || !contactPhone.trim()) {
      Alert.alert('Contact Required', 'Enter contact name and phone number.');
      return;
    }
    const newItem: TrustedContactItem = {
      id: String(Date.now()),
      name: contactName.trim(),
      phone: contactPhone.trim(),
      relationship: contactRelation.trim() || 'Trusted Contact',
    };
    setTrustedContacts((prev) => [newItem, ...prev]);
    setContactName('');
    setContactPhone('');
    setContactRelation('Family / Responder');
    setShowAddContact(false);
  };

  const handleSendSos = () => {
    const cleanType = alertType.trim() || 'SOS Emergency';
    const cleanPlace = placeInput.trim() || 'Current Location';

    const payload = {
      userName: displayName,
      alert_type: cleanType,
      location: cleanPlace,
      label: cleanPlace,
      evidenceUri: photoUri,
      sensor: {
        x: sensorReading.x,
        y: sensorReading.y,
        z: sensorReading.z,
        magnitude: sensorReading.magnitude,
        gyroMagnitude: sensorReading.gyroMagnitude,
        motionAlert: sensorReading.motionAlert,
      },
    };

    if (editingId !== null) {
      dispatch(
        updateAlertRequest({
          ...payload,
          id: editingId,
          status: statusText.trim() || 'EMERGENCY',
        })
      );
      setEditingId(null);
    } else {
      dispatch(
        createAlertRequest({
          ...payload,
          status: 'EMERGENCY',
        })
      );
    }

    setPhotoUri(null);
    setStatusText('EMERGENCY');
  };

  const activeMapsUrl = buildGoogleLocationUrl(placeInput);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView ref={scrollRef} contentContainerStyle={styles.container}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.8}
        >
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>

        <View style={styles.headerRow}>
          <View style={styles.headerTextCol}>
            <Text style={styles.topLabel}>COMMUNITY RESPONSE</Text>
            <Text style={styles.welcomeTitle}>Welcome, {displayName}!</Text>
            <Text style={styles.dashboardSub}>Emergency Dashboard</Text>
            <Text style={styles.smallMuted}>Your safety information in one place.</Text>
          </View>
          <View style={styles.sirenBadge}>
            <Text style={styles.sirenIcon}>🚨</Text>
          </View>
        </View>

        <View style={styles.redBanner}>
          <View style={styles.bannerIconBox}>
            <Text style={styles.bannerIcon}>🛡️</Text>
          </View>
          <View style={styles.bannerTextCol}>
            <Text style={styles.bannerTitle}>Stay Safe & Prepared</Text>
            <Text style={styles.bannerSub}>
              Your emergency tools and information are available below.
            </Text>
          </View>
        </View>

        <Text style={styles.sectionHeading}>Quick Access</Text>
        <Text style={styles.sectionSub}>Access your emergency tools</Text>

        <View style={styles.gridRow}>
          <TouchableOpacity
            style={styles.gridCard}
            onPress={() => void handleFetchPlace()}
          >
            <View style={[styles.tileIconBox, { backgroundColor: '#EFF6FF' }]}>
              <Text style={styles.tileIcon}>📍</Text>
            </View>
            <Text style={styles.tileTitle}>Location</Text>
            <Text style={styles.tileDesc}>View your current location</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.gridCard}
            onPress={() => void handleCapturePhoto()}
          >
            <View style={[styles.tileIconBox, { backgroundColor: '#FDF2F8' }]}>
              <Text style={styles.tileIcon}>📷</Text>
            </View>
            <Text style={styles.tileTitle}>Evidence</Text>
            <Text style={styles.tileDesc}>Capture emergency evidence</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.gridRow}>
          <TouchableOpacity
            style={styles.gridCard}
            onPress={() => void handleFetchPlace()}
          >
            <View style={[styles.tileIconBox, { backgroundColor: '#FEF9C3' }]}>
              <Text style={styles.tileIcon}>📱</Text>
            </View>
            <Text style={styles.tileTitle}>Sensors</Text>
            <Text style={styles.tileDesc}>Monitor device movement</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.gridCard}
            onPress={() => scrollRef.current?.scrollToEnd({ animated: true })}
          >
            <View style={[styles.tileIconBox, { backgroundColor: '#ECFDF5' }]}>
              <Text style={styles.tileIcon}>📁</Text>
            </View>
            <Text style={styles.tileTitle}>Incident Records</Text>
            <Text style={styles.tileDesc}>View saved evidence and incident details</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionHeading}>Emergency Assistance</Text>
        <Text style={styles.sectionSub}>Get help quickly when you need it.</Text>

        <View style={styles.whiteCard}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.shieldIconSmall}>🛡️</Text>
            <View>
              <Text style={styles.cardTitle}>Your Safety Status</Text>
              <Text style={styles.smallMuted}>Check your emergency information</Text>
            </View>
          </View>

          <View style={styles.readyRow}>
            <Text style={styles.greenDot}>●</Text>
            <View>
              <Text style={styles.readyTitle}>System Ready</Text>
              <Text style={styles.smallMuted}>
                Community Response is ready for use. ({permissionInfo})
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.sosBox}>
          <Text style={styles.sosPromptTitle}>🚨 Need Emergency Help?</Text>
          <Text style={styles.sosPromptSub}>
            Use the emergency button below if you need urgent assistance.
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Emergency Type (e.g. Medical Emergency, Fire)"
            value={alertType}
            onChangeText={setAlertType}
          />

          <TextInput
            style={styles.input}
            placeholder="Location / Place (e.g. Balulang, Cagayan de Oro City)"
            value={placeInput}
            onChangeText={setPlaceInput}
          />

          {editingId !== null && (
            <TextInput
              style={styles.input}
              placeholder="Status (EMERGENCY / STANDBY / RESOLVED)"
              value={statusText}
              onChangeText={setStatusText}
            />
          )}

          <TouchableOpacity
            style={styles.sosBtn}
            onPress={handleSendSos}
            disabled={submitting}
          >
            <Text style={styles.sosBtnText}>
              {submitting
                ? 'SAVING...'
                : editingId !== null
                ? '🚨 UPDATE EMERGENCY ALERT'
                : '🚨 EMERGENCY SOS'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.call911Box}
            onPress={() => void Linking.openURL('tel:911')}
          >
            <Text style={styles.call911Text}>For immediate danger, call 911.</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionHeading}>Your Information</Text>
        <Text style={styles.sectionSub}>Emergency details and records</Text>

        <View style={styles.whiteCard}>
          <Text style={styles.microLabel}>LOCATION</Text>
          <Text style={styles.cardTitle}>📍 Location Service</Text>
          <Text style={styles.smallMuted}>
            Place: {placeInput || 'Detecting or enter any place'}
          </Text>
          {!!activeMapsUrl && (
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => void openGoogleLocation(placeInput)}
            >
              <Text style={styles.secondaryBtnText}>Open in Google Location</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.whiteCard}>
          <Text style={styles.microLabel}>EMERGENCY CONTACTS</Text>
          <Text style={styles.cardTitle}>👥 Trusted People</Text>
          <Text style={styles.smallMuted}>
            People you can contact during an emergency.
          </Text>

          {trustedContacts.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No contact added</Text>
              <Text style={styles.smallMuted}>
                Add a family member, friend, or trusted person.
              </Text>
            </View>
          ) : (
            trustedContacts.map((c) => (
              <View key={c.id} style={styles.contactRow}>
                <View style={styles.headerTextCol}>
                  <Text style={styles.contactName}>{c.name}</Text>
                  <Text style={styles.smallMuted}>
                    {c.phone} • {c.relationship}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.smallActionBtn}
                  onPress={() => callEmergencyContact(c.phone)}
                >
                  <Text style={styles.smallActionText}>Call</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.smallActionBtnAlt}
                  onPress={() =>
                    smsEmergencyContact(
                      c.phone,
                      displayName,
                      alertType,
                      placeInput || 'Current Location'
                    )
                  }
                >
                  <Text style={styles.smallActionText}>SMS</Text>
                </TouchableOpacity>
              </View>
            ))
          )}

          {showAddContact && (
            <View style={styles.addContactForm}>
              <TextInput
                style={styles.input}
                placeholder="Contact Name"
                value={contactName}
                onChangeText={setContactName}
              />
              <TextInput
                style={styles.input}
                placeholder="Phone Number (09XXXXXXXXX)"
                keyboardType="phone-pad"
                value={contactPhone}
                onChangeText={setContactPhone}
              />
              <TextInput
                style={styles.input}
                placeholder="Relationship (e.g. Parent, Friend)"
                value={contactRelation}
                onChangeText={setContactRelation}
              />
              <TouchableOpacity
                style={styles.saveContactBtn}
                onPress={handleAddContact}
              >
                <Text style={styles.saveContactText}>Save Trusted Contact</Text>
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity
            style={styles.addContactBtn}
            onPress={() => setShowAddContact((prev) => !prev)}
          >
            <Text style={styles.addContactBtnText}>
              {showAddContact ? 'Close Contact Form' : '+ Add Emergency Contact'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.whiteCard}>
          <Text style={styles.cardTitle}>📷 Emergency Evidence</Text>
          <Text style={styles.smallMuted}>
            Capture photos or videos that may help document an emergency.
          </Text>
          {photoUri && (
            <Image source={{ uri: photoUri }} style={styles.evidenceImg} />
          )}
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => void handleCapturePhoto()}
          >
            <Text style={styles.secondaryBtnText}>
              {photoUri ? 'Retake Photo Evidence' : 'Capture Photo Evidence'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.reminderBox}>
          <Text style={styles.reminderTitle}>🚨 Emergency Reminder</Text>
          <Text style={styles.reminderSub}>
            If you are in immediate danger, contact local emergency services.
          </Text>
        </View>

        <View style={styles.whiteCard}>
          <View style={styles.recordsHeader}>
            <Text style={styles.cardTitle}>
              Saved Emergency Records ({alerts.length})
            </Text>
            <TouchableOpacity
              style={styles.refreshBtn}
              onPress={() => dispatch(fetchAlertsRequest())}
            >
              <Text style={styles.refreshText}>Refresh</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.smallMuted}>
            Sensor: {sensorReading.magnitude} g | Gyro:{' '}
            {sensorReading.gyroMagnitude ?? 0} rad/s
          </Text>

          {!!error && <Text style={styles.errorText}>{error}</Text>}

          {loading ? (
            <ActivityIndicator size="small" color="#B91C1C" />
          ) : (
            alerts.map((item: EmergencyAlert) => {
              const row = item as AlertRowWithReporter;
              const reporterLabel =
                row.userName || row.user_name || displayName;
              return (
                <View key={String(item.id)} style={styles.recordItem}>
                  <View style={styles.recordTop}>
                    <Text style={styles.recordType}>{item.alert_type}</Text>
                    <Text style={styles.statusTag}>
                      {item.status || 'EMERGENCY'}
                    </Text>
                  </View>
                  <Text style={styles.recordMeta}>
                    Reporter: {reporterLabel}
                  </Text>
                  <Text style={styles.recordMeta}>Place: {item.location}</Text>
                  <Text style={styles.recordDate}>
                    {formatAlertDate(item.created_at)}
                  </Text>
                  <View style={styles.recordActions}>
                    <TouchableOpacity
                      style={styles.editBtn}
                      onPress={() => {
                        setEditingId(item.id);
                        setAlertType(item.alert_type);
                        setPlaceInput(item.location);
                        setStatusText(item.status || 'EMERGENCY');
                      }}
                    >
                      <Text style={styles.actionBtnText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.delBtn}
                      onPress={() => dispatch(deleteAlertRequest(item.id))}
                    >
                      <Text style={styles.actionBtnText}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  container: { padding: 18, paddingTop: 22, paddingBottom: 40 },
  backBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: 14,
  },
  backBtnText: { color: '#991B1B', fontWeight: '700', fontSize: 13 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  headerTextCol: { flex: 1 },
  topLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#B91C1C',
    letterSpacing: 1,
    marginBottom: 4,
  },
  welcomeTitle: { fontSize: 26, fontWeight: '800', color: '#0F172A' },
  dashboardSub: { fontSize: 18, fontWeight: '700', color: '#1E293B', marginTop: 2 },
  smallMuted: { fontSize: 12, color: '#64748B', marginTop: 2, lineHeight: 17 },
  sirenBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sirenIcon: { fontSize: 22 },
  redBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#B91C1C',
    borderRadius: 18,
    padding: 16,
    marginBottom: 22,
  },
  bannerIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  bannerIcon: { fontSize: 20 },
  bannerTextCol: { flex: 1 },
  bannerTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  bannerSub: { color: '#FEE2E2', fontSize: 12, marginTop: 2 },
  sectionHeading: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  sectionSub: { fontSize: 13, color: '#64748B', marginBottom: 12 },
  gridRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  gridCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  tileIconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  tileIcon: { fontSize: 18 },
  tileTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  tileDesc: { fontSize: 12, color: '#64748B', marginTop: 3 },
  whiteCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  shieldIconSmall: { fontSize: 20 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  readyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 12,
  },
  greenDot: { color: '#16A34A', fontSize: 14 },
  readyTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  sosBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 18,
    padding: 16,
    marginBottom: 22,
  },
  sosPromptTitle: {
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '800',
    color: '#991B1B',
  },
  sosPromptSub: {
    textAlign: 'center',
    fontSize: 12,
    color: '#991B1B',
    marginTop: 4,
    marginBottom: 12,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 11,
    fontSize: 13,
    color: '#0F172A',
    marginBottom: 10,
  },
  sosBtn: {
    backgroundColor: '#DC2626',
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  sosBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800', letterSpacing: 0.5 },
  call911Box: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  call911Text: { color: '#991B1B', fontWeight: '700', fontSize: 13 },
  microLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  emptyBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 14,
    marginTop: 10,
    marginBottom: 12,
  },
  emptyTitle: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
  addContactForm: { marginTop: 10, marginBottom: 6 },
  saveContactBtn: {
    backgroundColor: '#0F766E',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 8,
  },
  saveContactText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  addContactBtn: {
    backgroundColor: '#B91C1C',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  addContactBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  contactName: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  smallActionBtn: {
    backgroundColor: '#16A34A',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  smallActionBtnAlt: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  smallActionText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  secondaryBtn: {
    backgroundColor: '#0F172A',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  secondaryBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  evidenceImg: { width: '100%', height: 160, borderRadius: 12, marginTop: 10 },
  reminderBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  reminderTitle: { fontSize: 14, fontWeight: '800', color: '#991B1B' },
  reminderSub: { fontSize: 12, color: '#991B1B', marginTop: 3 },
  recordsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  refreshBtn: {
    backgroundColor: '#0F766E',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  refreshText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  errorText: { color: '#DC2626', fontSize: 12, marginTop: 6 },
  recordItem: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 10,
    marginTop: 10,
  },
  recordTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  recordType: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  statusTag: {
    fontSize: 10,
    fontWeight: '800',
    color: '#991B1B',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  recordMeta: { fontSize: 12, color: '#334155', marginTop: 3 },
  recordDate: { fontSize: 11, color: '#64748B', marginTop: 3 },
  recordActions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  editBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  delBtn: {
    backgroundColor: '#64748B',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  actionBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
});