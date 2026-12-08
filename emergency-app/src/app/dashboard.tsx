import React, { useState, useEffect } from 'react';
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
import {
  getCurrentSupabaseUser,
  logoutFromSupabase,
} from '../services/emergencyService';
import { EmergencyAlert } from '../types/emergency';
import {
  getCurrentLocationLabel,
  capturePhotoEvidence,
  callEmergencyContact,
  smsEmergencyContact,
  subscribeMotionSensor,
  SensorReading,
} from '../services/deviceHelpers';
import { EmergencyContact } from '../components/EmergencyContact';
import { StatusCard } from '../components/StatusCard';
import { LocationCard } from '../components/LocationCard';
import { EmergencyButton } from '../components/EmergencyButton';

function formatAlertDate(createdAt?: string | number | Date | null): string {
  if (!createdAt) return new Date().toLocaleString();
  const d = new Date(createdAt);
  return Number.isNaN(d.getTime())
    ? new Date().toLocaleString()
    : d.toLocaleString();
}

function buildGoogleMapsUrl(locationText: string): string | null {
  const clean = (locationText || '').trim();
  if (!clean) return null;

  const coordMatch = clean.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
  if (coordMatch && coordMatch[1] && coordMatch[2]) {
    return `https://www.google.com/maps/search/?api=1&query=${coordMatch[1]},${coordMatch[2]}`;
  }

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    clean
  )}`;
}

async function openGoogleLocation(locationText: string): Promise<void> {
  const url = buildGoogleMapsUrl(locationText);
  if (!url) {
    Alert.alert('Location Missing', 'No valid location or coordinates found.');
    return;
  }

  try {
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
    } else {
      await Linking.openURL(url);
    }
  } catch {
    Alert.alert('Google Maps Error', 'Unable to open Google Maps link.');
  }
}

export default function EmergencyDashboardScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ userEmail?: string; userName?: string }>();
  const dispatch = useDispatch<AppDispatch>();

  const { alerts, loading, submitting, error } = useSelector(
    (state: RootState) => state.alertsState
  );

  const [sessionEmail, setSessionEmail] = useState<string>(
    params.userEmail || 'Active Session'
  );
  const [loggingOut, setLoggingOut] = useState(false);

  const [userName, setUserName] = useState(params.userName || '');
  const [alertType, setAlertType] = useState('');
  const [location, setLocation] = useState('Fetching GPS...');
  const [loadingGPS, setLoadingGPS] = useState(false);
  const [permissionInfo, setPermissionInfo] = useState('Checking permission...');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [statusText, setStatusText] = useState('EMERGENCY');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [sensorReading, setSensorReading] = useState<SensorReading>({
    x: 0,
    y: 0,
    z: 1,
    magnitude: 1,
    motionAlert: false,
    gyroMagnitude: 0,
    sensorAvailable: true,
  });

  const handleFetchGps = async () => {
    setLoadingGPS(true);
    const res = await getCurrentLocationLabel();
    setLocation(res.label);
    setPermissionInfo(
      res.fallbackUsed
        ? `Fallback active (${res.permissionStatus})`
        : `Granted (${res.permissionStatus})`
    );
    setLoadingGPS(false);
  };

  const handleCapturePhoto = async () => {
    const uri = await capturePhotoEvidence();
    if (uri) setPhotoUri(uri);
  };

  useEffect(() => {
    dispatch(fetchAlertsRequest());
    handleFetchGps();
    getCurrentSupabaseUser().then((user) => {
      if (user.email) {
        setSessionEmail(user.email);
      }
    });
  }, [dispatch]);

  useEffect(() => {
    const unsubscribe = subscribeMotionSensor(setSensorReading);
    return unsubscribe;
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);
    await logoutFromSupabase();
    setLoggingOut(false);
    router.replace('/');
  };

  const activeReporter =
    userName.trim() || sessionEmail || 'Emergency Responder';

  const handleSave = () => {
    if (!alertType.trim() || !location.trim()) {
      Alert.alert('Validation', 'Please provide an emergency type and location.');
      return;
    }

    const payload = {
      userName: activeReporter,
      alert_type: alertType.trim(),
      location: location.trim(),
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

    setAlertType('');
    setPhotoUri(null);
    setStatusText('EMERGENCY');
  };

  const currentMapsUrl = buildGoogleMapsUrl(location);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topHeaderCard}>
          <View style={styles.headerTextWrap}>
            <Text style={styles.title}>Emergency Response Dashboard</Text>
            <Text style={styles.sessionText}>Account: {sessionEmail}</Text>
          </View>
          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={() => void handleLogout()}
            disabled={loggingOut}
          >
            <Text style={styles.btnText}>
              {loggingOut ? 'Logging out...' : 'Logout'}
            </Text>
          </TouchableOpacity>
        </View>

        <EmergencyContact
          name={`${activeReporter} (Blood Type: O+)`}
          phone="09171234567"
          relationship="Primary Emergency Contact"
          onCall={(phone: string) => callEmergencyContact(phone)}
          onSms={(phone: string) =>
            smsEmergencyContact(
              phone,
              activeReporter,
              alertType || 'SOS Emergency',
              location
            )
          }
        />

        <StatusCard
          title="Accelerometer & Gyroscope Sensors"
          value={
            sensorReading.sensorAvailable
              ? `${sensorReading.magnitude} g | Gyro: ${sensorReading.gyroMagnitude} rad/s — ${
                  sensorReading.motionAlert ? 'HIGH MOTION ALERT' : 'Normal'
                }`
              : 'Sensor unavailable on this device/browser (Fallback active)'
          }
          variant={sensorReading.motionAlert ? 'danger' : 'safe'}
        />

        <StatusCard
          title="Location Permission & Fallback Status"
          value={permissionInfo}
          variant="neutral"
        />

        {!!error && (
          <StatusCard
            title="Database / Sync Notice"
            value={error}
            variant="danger"
          />
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {editingId ? `Update Alert #${editingId}` : 'Report Emergency Incident'}
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Reporter Name (enter any name)"
            value={userName}
            onChangeText={setUserName}
          />

          <TextInput
            style={styles.input}
            placeholder="Emergency Type (e.g. Medical, Fire, Flood, Earthquake)"
            value={alertType}
            onChangeText={setAlertType}
          />

          <LocationCard
            label="GPS Location"
            value={location}
            onChangeText={setLocation}
            onFetchGPS={handleFetchGps}
            loadingGPS={loadingGPS}
          />

          {currentMapsUrl && (
            <View style={styles.currentMapBox}>
              <Text style={styles.mapLinkText} numberOfLines={1}>
                Google Maps: {currentMapsUrl}
              </Text>
              <TouchableOpacity
                style={styles.mapBtn}
                onPress={() => void openGoogleLocation(location)}
              >
                <Text style={styles.btnText}>Go to Google Location</Text>
              </TouchableOpacity>
            </View>
          )}

          <EmergencyButton
            title={photoUri ? 'Retake Camera Evidence' : 'Capture Camera Evidence'}
            onPress={handleCapturePhoto}
            variant="secondary"
          />

          {photoUri && <Image source={{ uri: photoUri }} style={styles.photo} />}

          {editingId !== null && (
            <TextInput
              style={styles.input}
              placeholder="Status (EMERGENCY / STANDBY / SAFE / RESOLVED)"
              value={statusText}
              onChangeText={setStatusText}
            />
          )}

          <EmergencyButton
            title={editingId !== null ? 'UPDATE ALERT' : 'SEND SOS & SAVE RECORD'}
            onPress={handleSave}
            variant={editingId !== null ? 'warning' : 'danger'}
            loading={submitting}
          />
        </View>

        <View style={styles.listHeaderRow}>
          <Text style={styles.sectionTitle}>
            Saved Emergency Records ({alerts.length})
          </Text>
          <TouchableOpacity
            style={styles.refreshBtn}
            onPress={() => dispatch(fetchAlertsRequest())}
          >
            <Text style={styles.btnText}>Refresh DB</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#DC2626" />
        ) : (
          alerts.map((item: EmergencyAlert) => {
            const itemMapsUrl = buildGoogleMapsUrl(item.location);
            return (
              <View key={String(item.id)} style={styles.alertCard}>
                <View style={styles.alertHeader}>
                  <Text style={styles.alertTitle}>{item.alert_type}</Text>
                  <Text style={styles.badge}>{item.status || 'EMERGENCY'}</Text>
                </View>
                <Text style={styles.meta}>Location: {item.location}</Text>
                {itemMapsUrl && (
                  <>
                    <Text style={styles.mapLinkText} numberOfLines={1}>
                      Google Maps: {itemMapsUrl}
                    </Text>
                    <TouchableOpacity
                      style={styles.mapBtn}
                      onPress={() => void openGoogleLocation(item.location)}
                    >
                      <Text style={styles.btnText}>Go to Google Location</Text>
                    </TouchableOpacity>
                  </>
                )}
                <Text style={styles.date}>
                  Reported: {formatAlertDate(item.created_at)}
                </Text>
                <View style={styles.row}>
                  <TouchableOpacity
                    style={styles.editBtn}
                    onPress={() => {
                      setEditingId(Number(item.id));
                      setAlertType(item.alert_type);
                      setLocation(item.location);
                      setStatusText(item.status || 'EMERGENCY');
                    }}
                  >
                    <Text style={styles.btnText}>Edit / Resolve</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.delBtn}
                    onPress={() => dispatch(deleteAlertRequest(Number(item.id)))}
                  >
                    <Text style={styles.btnText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  content: { padding: 16, paddingTop: 28 },
  topHeaderCard: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 10,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerTextWrap: { flex: 1 },
  title: { fontSize: 18, fontWeight: '700', color: '#991B1B' },
  sessionText: {
    fontSize: 12,
    color: '#0F766E',
    fontWeight: '600',
    marginTop: 3,
  },
  logoutBtn: {
    backgroundColor: '#111827',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 10,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 11,
    marginBottom: 12,
    fontSize: 14,
  },
  currentMapBox: {
    marginBottom: 12,
    padding: 10,
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
  },
  mapLinkText: {
    fontSize: 11,
    color: '#1D4ED8',
    marginTop: 4,
  },
  mapBtn: {
    marginTop: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#0F766E',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  photo: { width: '100%', height: 170, borderRadius: 8, marginBottom: 12 },
  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
  refreshBtn: {
    backgroundColor: '#0F766E',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  alertCard: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#DC2626',
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alertTitle: { fontSize: 15, fontWeight: '700', color: '#111827' },
  badge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#991B1B',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  meta: { fontSize: 13, color: '#374151', marginTop: 4 },
  date: { fontSize: 12, color: '#6B7280', marginTop: 4 },
  row: { flexDirection: 'row', gap: 10, marginTop: 10 },
  editBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  delBtn: {
    backgroundColor: '#6B7280',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
});