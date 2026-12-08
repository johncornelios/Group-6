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
} from 'react-native';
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
  loginWithSupabase,
  registerWithSupabase,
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

export default function MainScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const { alerts, loading, submitting, error } = useSelector(
    (state: RootState) => state.alertsState
  );

  // Supabase Auth State
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [loggedInUser, setLoggedInUser] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Form & CRUD State
  const [userName, setUserName] = useState('Mary Angel M. Amolato');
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
    getCurrentSupabaseUser().then((u) => {
      if (u.email) setLoggedInUser(u.email);
    });
  }, [dispatch]);

  useEffect(() => {
    const unsubscribe = subscribeMotionSensor(setSensorReading);
    return unsubscribe;
  }, []);

  const handleLogin = async () => {
    if (!authEmail.trim() || !authPassword.trim()) {
      Alert.alert('Login Required', 'Please enter email and password.');
      return;
    }
    setAuthLoading(true);
    const res = await loginWithSupabase(authEmail, authPassword);
    setAuthLoading(false);
    if (res.error) {
      Alert.alert('Login Failed', res.error);
      return;
    }
    setLoggedInUser(res.userEmail);
    setAuthPassword('');
    Alert.alert('Logged In', `Signed in as ${res.userEmail}`);
  };

  const handleRegister = async () => {
    if (!authEmail.trim() || !authPassword.trim()) {
      Alert.alert('Register Required', 'Please enter email and password (min 6 chars).');
      return;
    }
    setAuthLoading(true);
    const res = await registerWithSupabase(authEmail, authPassword);
    setAuthLoading(false);
    if (res.error) {
      Alert.alert('Register Failed', res.error);
      return;
    }
    setLoggedInUser(res.userEmail);
    setAuthPassword('');
    Alert.alert('Registered', `Account created for ${res.userEmail}`);
  };

  const handleLogout = async () => {
    setAuthLoading(true);
    await logoutFromSupabase();
    setLoggedInUser(null);
    setAuthLoading(false);
  };

  const handleSave = () => {
    if (!alertType.trim() || !location.trim()) {
      Alert.alert('Validation', 'Please provide an emergency type and location.');
      return;
    }

    const cleanReporter =
      userName.trim() || loggedInUser || 'Mary Angel M. Amolato';

    const commonPayload = {
      userName: cleanReporter,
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
          ...commonPayload,
          id: editingId,
          status: statusText.trim() || 'EMERGENCY',
        })
      );
      setEditingId(null);
    } else {
      dispatch(
        createAlertRequest({
          ...commonPayload,
          status: 'EMERGENCY',
        })
      );
    }

    setAlertType('');
    setPhotoUri(null);
    setStatusText('EMERGENCY');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Community Emergency Response Assistant</Text>
        <Text style={styles.subtitle}>Group 6 PIT • Mary Angel M. Amolato</Text>

        {/* SUPABASE AUTH */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Supabase Account Login</Text>
          {loggedInUser ? (
            <View>
              <Text style={styles.meta}>Active Session: {loggedInUser}</Text>
              <EmergencyButton
                title="LOG OUT"
                onPress={() => void handleLogout()}
                variant="secondary"
                loading={authLoading}
              />
            </View>
          ) : (
            <View>
              <TextInput
                style={styles.input}
                placeholder="Email"
                autoCapitalize="none"
                keyboardType="email-address"
                value={authEmail}
                onChangeText={setAuthEmail}
              />
              <TextInput
                style={styles.input}
                placeholder="Password"
                secureTextEntry
                value={authPassword}
                onChangeText={setAuthPassword}
              />
              <View style={styles.row}>
                <TouchableOpacity
                  style={styles.loginBtn}
                  onPress={() => void handleLogin()}
                  disabled={authLoading}
                >
                  <Text style={styles.btnText}>
                    {authLoading ? 'Loading...' : 'Login'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.signupBtn}
                  onPress={() => void handleRegister()}
                  disabled={authLoading}
                >
                  <Text style={styles.btnText}>Register</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        <EmergencyContact
          name={`${userName || 'Mary Angel M. Amolato'} (Blood Type: O+)`}
          phone="09171234567"
          relationship="Primary Emergency Contact"
          onCall={(phone: string) => callEmergencyContact(phone)}
          onSms={(phone: string) =>
            smsEmergencyContact(
              phone,
              userName || 'Mary Angel M. Amolato',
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

        {/* CREATE / UPDATE FORM */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {editingId ? `Update Alert #${editingId}` : 'Report Emergency Incident'}
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Reporter Name"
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

          <EmergencyButton
            title={photoUri ? 'Retake Camera Evidence' : 'Capture Camera Evidence'}
            onPress={handleCapturePhoto}
            variant="secondary"
          />

          {photoUri && <Image source={{ uri: photoUri }} style={styles.photo} />}

          {editingId !== null && (
            <TextInput
              style={styles.input}
              placeholder="Status (EMERGENCY / STANDBY / SAFE)"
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

        {/* READ / UPDATE / DELETE LIST */}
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
          alerts.map((item: EmergencyAlert) => (
            <View key={String(item.id)} style={styles.alertCard}>
              <View style={styles.alertHeader}>
                <Text style={styles.alertTitle}>{item.alert_type}</Text>
                <Text style={styles.badge}>{item.status || 'EMERGENCY'}</Text>
              </View>
              <Text style={styles.meta}>Location: {item.location}</Text>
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
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  content: { padding: 16, paddingTop: 32 },
  title: {
    fontSize: 21,
    fontWeight: '700',
    color: '#991B1B',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F766E',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 14,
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
  date: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  row: { flexDirection: 'row', gap: 10, marginTop: 10 },
  loginBtn: {
    flex: 1,
    backgroundColor: '#1D4ED8',
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: 'center',
  },
  signupBtn: {
    flex: 1,
    backgroundColor: '#059669',
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: 'center',
  },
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