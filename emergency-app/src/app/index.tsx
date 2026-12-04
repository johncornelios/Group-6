import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import {
  DEFAULT_PROFILE,
  clearEmergencyProfile,
  getSavedProfile,
  saveEmergencyProfile,
} from '../services/emergencyService';
import {
  capturePhotoEvidence,
  getCurrentLocationLabel,
  subscribeMotionSensor,
} from '../services/deviceHelpers';
import {
  EmergencyAlert,
  SavedEmergencyProfile,
  SensorReading,
} from '../types/emergency';
import { ALERT_ACTIONS } from '../store/alertReducer';
import { RootState } from '../store';
import { StatusCard } from '../components/StatusCard';
import { EmergencyButton } from '../components/EmergencyButton';
import { LocationCard } from '../components/LocationCard';
import { EvidenceCard } from '../components/EvidenceCard';
import { EmergencyContact } from '../components/EmergencyContact';

export default function EmergencyDashboardScreen() {
  const dispatch = useDispatch();
  const {
    alerts,
    loading,
    error: storeError,
    fromCache: offlineCache,
  } = useSelector((state: RootState) => state.alertsState);

  const [alertType, setAlertType] = useState<string>('Medical Emergency');
  const [location, setLocation] = useState<string>('Cagayan de Oro City');
  const [editingId, setEditingId] = useState<number | null>(null);

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [sensor, setSensor] = useState<SensorReading>({
    x: 0,
    y: 0,
    z: 1,
    motionAlert: false,
  });

  const [profile, setProfile] = useState<SavedEmergencyProfile>(DEFAULT_PROFILE);
  const [showProfileForm, setShowProfileForm] = useState<boolean>(false);

  useEffect(() => {
    dispatch({ type: ALERT_ACTIONS.FETCH_REQUEST });
    getSavedProfile().then(setProfile).catch(() => {});
    const unsubscribe = subscribeMotionSensor(setSensor);
    return unsubscribe;
  }, [dispatch]);

  const handleUseLocation = async (): Promise<void> => {
    try {
      const { label } = await getCurrentLocationLabel();
      setLocation(label);
    } catch (err: any) {
      Alert.alert('Location Notice', err.message);
    }
  };

  const handleTakePhoto = async (): Promise<void> => {
    try {
      const uri = await capturePhotoEvidence();
      if (uri) setPhotoUri(uri);
    } catch (err: any) {
      Alert.alert('Camera Notice', err.message);
    }
  };

  const handleSaveAlert = (): void => {
    if (!alertType.trim() || !location.trim()) {
      Alert.alert('Required Fields', 'Enter both emergency type and location.');
      return;
    }

    if (editingId !== null) {
      dispatch({
        type: ALERT_ACTIONS.UPDATE_REQUEST,
        payload: {
          id: editingId,
          updates: {
            alert_type: alertType.trim(),
            location: location.trim(),
          },
        },
      });
      setEditingId(null);
    } else {
      dispatch({
        type: ALERT_ACTIONS.CREATE_REQUEST,
        payload: {
          alert_type: alertType.trim(),
          location: location.trim(),
          status: 'ACTIVE',
        },
      });
    }
  };

  const handleToggleStatus = (item: EmergencyAlert): void => {
    const nextStatus = item.status === 'ACTIVE' ? 'RESOLVED' : 'ACTIVE';
    dispatch({
      type: ALERT_ACTIONS.UPDATE_REQUEST,
      payload: {
        id: item.id,
        updates: { status: nextStatus },
      },
    });
  };

  const handleDeleteAlert = async (id: number): Promise<void> => {
    const confirmed =
      Platform.OS === 'web'
        ? window.confirm('Delete this emergency alert?')
        : await new Promise<boolean>((resolve) => {
            Alert.alert('Delete Alert', 'Remove this emergency alert?', [
              { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
              { text: 'Delete', style: 'destructive', onPress: () => resolve(true) },
            ]);
          });

    if (!confirmed) return;

    dispatch({
      type: ALERT_ACTIONS.DELETE_REQUEST,
      payload: id,
    });
    if (editingId === id) setEditingId(null);
  };

  const handleSaveProfile = async (): Promise<void> => {
    await saveEmergencyProfile(profile);
    setShowProfileForm(false);
    Alert.alert('Saved', 'Emergency user & contact info saved locally.');
  };

  const handleClearProfile = async (): Promise<void> => {
    await clearEmergencyProfile();
    setProfile(DEFAULT_PROFILE);
    Alert.alert('Cleared', 'Saved emergency info removed.');
  };

  const activeCount = alerts.filter((a: EmergencyAlert) => a.status === 'ACTIVE').length;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <Text style={styles.header}>Community Emergency Response</Text>

      <View style={styles.dashboardRow}>
        <StatusCard
          title="Emergency Status"
          value={activeCount > 0 ? `${activeCount} ACTIVE` : 'STANDBY'}
          variant={activeCount > 0 ? 'danger' : 'safe'}
        />
        <StatusCard
          title="Motion Sensor"
          value={sensor.motionAlert ? 'HIGH MOTION' : 'STABLE'}
          subtitle={`XYZ: ${sensor.x.toFixed(1)}, ${sensor.y.toFixed(1)}, ${sensor.z.toFixed(1)}`}
          variant={sensor.motionAlert ? 'danger' : 'neutral'}
        />
      </View>

      {offlineCache && (
        <Text style={styles.offlineBanner}>
          Offline Mode: Showing locally cached alerts
        </Text>
      )}

      {!!storeError && <Text style={styles.errorBanner}>{storeError}</Text>}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          {editingId !== null ? 'Edit Emergency Alert' : 'Trigger Emergency Alert'}
        </Text>

        <Text style={styles.fieldLabel}>Emergency Type</Text>
        <TextInput
          style={styles.input}
          value={alertType}
          onChangeText={setAlertType}
          placeholder="Emergency Type (e.g., Medical, Fire, Flood)"
        />

        <LocationCard
          location={location}
          onChangeLocation={setLocation}
          onFetchGps={handleUseLocation}
        />

        <EvidenceCard
          photoUri={photoUri}
          onCapturePhoto={handleTakePhoto}
          onRemovePhoto={() => setPhotoUri(null)}
        />

        <View style={styles.rowGap}>
          <EmergencyButton
            label={editingId !== null ? 'Save Alert Changes' : 'Send Emergency Alert'}
            variant="primary"
            onPress={handleSaveAlert}
            disabled={loading}
          />
          {editingId !== null && (
            <EmergencyButton
              label="Cancel Edit"
              variant="secondary"
              onPress={() => {
                setEditingId(null);
                setAlertType('Medical Emergency');
                setLocation('Cagayan de Oro City');
              }}
            />
          )}
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>Saved User & Contact</Text>
          <TouchableOpacity onPress={() => setShowProfileForm((v: boolean) => !v)}>
            <Text style={styles.linkText}>{showProfileForm ? 'Close' : 'Edit Info'}</Text>
          </TouchableOpacity>
        </View>

        {showProfileForm ? (
          <>
            <TextInput
              style={styles.input}
              value={profile.fullName}
              onChangeText={(fullName: string) =>
                setProfile((p: SavedEmergencyProfile) => ({ ...p, fullName }))
              }
              placeholder="Your Full Name"
            />
            <TextInput
              style={styles.input}
              value={profile.bloodType}
              onChangeText={(bloodType: string) =>
                setProfile((p: SavedEmergencyProfile) => ({ ...p, bloodType }))
              }
              placeholder="Blood Type (e.g., O+, A+)"
            />
            <TextInput
              style={styles.input}
              value={profile.medicalNotes}
              onChangeText={(medicalNotes: string) =>
                setProfile((p: SavedEmergencyProfile) => ({ ...p, medicalNotes }))
              }
              placeholder="Allergies / Medical Notes"
            />
            <TextInput
              style={styles.input}
              value={profile.contactName}
              onChangeText={(contactName: string) =>
                setProfile((p: SavedEmergencyProfile) => ({ ...p, contactName }))
              }
              placeholder="Emergency Contact Name"
            />
            <TextInput
              style={styles.input}
              value={profile.contactPhone}
              onChangeText={(contactPhone: string) =>
                setProfile((p: SavedEmergencyProfile) => ({ ...p, contactPhone }))
              }
              placeholder="Emergency Contact Phone"
              keyboardType="phone-pad"
            />
            <View style={styles.rowGap}>
              <EmergencyButton
                label="Save Profile"
                variant="primary"
                onPress={handleSaveProfile}
              />
              <EmergencyButton
                label="Clear"
                variant="secondary"
                onPress={handleClearProfile}
              />
            </View>
          </>
        ) : (
          <EmergencyContact
            userName={profile.fullName}
            bloodType={profile.bloodType}
            medicalNotes={profile.medicalNotes}
            contactName={profile.contactName}
            phone={profile.contactPhone}
            relationship="Primary Contact"
            onCall={() => Linking.openURL(`tel:${profile.contactPhone}`)}
          />
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>Emergency Alerts ({alerts.length})</Text>
          <TouchableOpacity onPress={() => dispatch({ type: ALERT_ACTIONS.FETCH_REQUEST })}>
            <Text style={styles.linkText}>Refresh</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={alerts}
          scrollEnabled={false}
          keyExtractor={(item: EmergencyAlert) => String(item.id)}
          ListEmptyComponent={
            <Text style={styles.infoText}>No emergency alerts recorded yet.</Text>
          }
          renderItem={({ item }: { item: EmergencyAlert }) => (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{item.alert_type}</Text>
              <Text style={styles.cardSub}>
                {item.location} • {item.status}
              </Text>
              <View style={styles.cardActions}>
                <TouchableOpacity
                  style={styles.chipBtn}
                  onPress={() => handleToggleStatus(item)}
                >
                  <Text style={styles.chipText}>
                    {item.status === 'ACTIVE' ? 'Mark Resolved' : 'Set Active'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.chipBtn}
                  onPress={() => {
                    setEditingId(item.id);
                    setAlertType(item.alert_type);
                    setLocation(item.location);
                  }}
                >
                  <Text style={styles.chipText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.chipBtn, styles.dangerChip]}
                  onPress={() => handleDeleteAlert(item.id)}
                >
                  <Text style={[styles.chipText, { color: '#fff' }]}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  contentContainer: {
    padding: 16,
    paddingBottom: 40,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  header: { fontSize: 22, fontWeight: '800', color: '#111827', marginBottom: 12 },
  dashboardRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  offlineBanner: {
    backgroundColor: '#fef3c7',
    color: '#92400e',
    padding: 8,
    borderRadius: 8,
    marginBottom: 12,
    fontWeight: '600',
  },
  errorBanner: {
    backgroundColor: '#fee2e2',
    color: '#991b1b',
    padding: 8,
    borderRadius: 8,
    marginBottom: 12,
    fontWeight: '600',
  },
  section: {
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 14,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 10 },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: '#374151', marginBottom: 6 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  rowGap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  linkText: { color: '#2563eb', fontWeight: '700', fontSize: 13 },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    backgroundColor: '#fff',
    fontSize: 14,
  },
  infoText: { fontSize: 14, color: '#374151', marginBottom: 6 },
  card: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
    backgroundColor: '#fafafa',
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#111827' },
  cardSub: { fontSize: 13, color: '#4b5563', marginTop: 2 },
  cardActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  chipBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#fff',
  },
  chipText: { fontSize: 12, fontWeight: '700', color: '#1f2937' },
  dangerChip: { backgroundColor: '#b91c1c', borderColor: '#b91c1c' },
});