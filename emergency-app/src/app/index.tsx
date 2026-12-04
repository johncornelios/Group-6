import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  StyleSheet,
  Alert,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../store';
import * as emergencySlice from '../store/emergencySlice';
import { EmergencyAlert } from '../types/emergency';
import {
  deviceHelpers,
  getCurrentLocationLabel,
  subscribeMotionSensor,
  SensorReading,
} from '../services/deviceHelpers';
import { LocationCard } from '../components/LocationCard';

interface UserProfile {
  id?: string | number;
  name: string;
  email: string;
  blood_type?: string;
  emergency_contact?: string;
}

function formatAlertDate(createdAt?: string | number | Date | null): string {
  if (!createdAt) {
    return new Date().toLocaleString();
  }
  const parsed = new Date(createdAt);
  return Number.isNaN(parsed.getTime())
    ? new Date().toLocaleString()
    : parsed.toLocaleString();
}

export default function MainScreen() {
  const dispatch = useDispatch();
  const alertsState: any = useSelector(
    (state: RootState) => (state as any).alertsState ?? state
  );

  const alerts: EmergencyAlert[] = Array.isArray(alertsState?.alerts)
    ? alertsState.alerts
    : Array.isArray(alertsState?.items)
    ? alertsState.items
    : [];
  const loading: boolean = Boolean(alertsState?.loading);
  const submitting: boolean = Boolean(alertsState?.submitting);
  const error: string | null = alertsState?.error ?? null;

  // Auth & user profile state
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [bloodType, setBloodType] = useState('O+');
  const [emergencyContact, setEmergencyContact] = useState('09171234567');

  // CRUD, Camera, GPS & Sensor states
  const [alertType, setAlertType] = useState('');
  const [location, setLocation] = useState('Fetching GPS...');
  const [loadingGPS, setLoadingGPS] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [statusText, setStatusText] = useState('ACTIVE');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deviceError, setDeviceError] = useState<string | null>(null);
  const [sensorReading, setSensorReading] = useState<SensorReading>({
    x: 0,
    y: 0,
    z: 0,
    magnitude: 1,
    motionAlert: false,
  });

  const dispatchSliceAction = (names: string[], payload?: unknown) => {
    const sliceAny = emergencySlice as Record<string, any>;
    for (const actionName of names) {
      if (typeof sliceAny[actionName] === 'function') {
        dispatch(sliceAny[actionName](payload));
        return true;
      }
    }
    return false;
  };

  const handleFetchGps = async () => {
    try {
      setLoadingGPS(true);
      setDeviceError(null);
      const label = await getCurrentLocationLabel();
      setLocation(label);
    } catch (err: any) {
      setDeviceError(err.message);
      setLocation('8.46763, 124.64271 (Fallback)');
    } finally {
      setLoadingGPS(false);
    }
  };

  useEffect(() => {
    dispatchSliceAction([
      'fetchAlertsRequest',
      'getAlertsRequest',
      'loadAlertsRequest',
    ]);
    handleFetchGps();
  }, [currentUser]);

  useEffect(() => {
    const unsubscribe = subscribeMotionSensor((reading) => {
      setSensorReading(reading);
    });
    return unsubscribe;
  }, []);

  const handleTakePhoto = async () => {
    try {
      setDeviceError(null);
      const uri = await deviceHelpers.capturePhotoEvidence();
      if (uri) {
        setPhotoUri(uri);
      }
    } catch (err: any) {
      setDeviceError(err.message);
      Alert.alert('Camera Permission', err.message);
    }
  };

  const handleCallContact = () => {
    const targetPhone = currentUser?.emergency_contact || emergencyContact;
    if (!targetPhone) return;
    deviceHelpers.callEmergencyContact(targetPhone);
  };

  const handleSmsLocation = () => {
    const targetPhone = currentUser?.emergency_contact || emergencyContact;
    if (!targetPhone) return;
    deviceHelpers.smsEmergencyContact(
      targetPhone,
      currentUser?.name || 'Resident',
      alertType || 'SOS Emergency',
      location
    );
  };

  const handleAuthSubmit = () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Validation', 'Email and password are required.');
      return;
    }
    if (isRegisterMode && !name.trim()) {
      Alert.alert('Validation', 'Full name is required.');
      return;
    }

    setAuthLoading(true);
    setCurrentUser({
      id: Date.now(),
      name: isRegisterMode ? name.trim() : email.split('@')[0],
      email: email.trim(),
      blood_type: bloodType,
      emergency_contact: emergencyContact,
    });
    setAuthLoading(false);
  };

  const handleLogout = () => {
    dispatchSliceAction(['logoutUser', 'logoutRequest', 'clearAuth']);
    setCurrentUser(null);
  };

  const handleSaveAlert = () => {
    if (!alertType.trim() || !location.trim()) {
      Alert.alert('Validation', 'Please enter an alert type and GPS location.');
      return;
    }

    if (editingId !== null) {
      dispatchSliceAction(
        ['updateAlertRequest', 'editAlertRequest', 'updateEmergencyRequest'],
        {
          id: editingId,
          alert_type: alertType,
          location,
          status: statusText,
          photo_uri: photoUri,
        }
      );
      setEditingId(null);
    } else {
      dispatchSliceAction(
        ['createAlertRequest', 'addAlertRequest', 'createEmergencyRequest'],
        {
          alert_type: alertType,
          location,
          status: 'ACTIVE',
          photo_uri: photoUri,
          user_id: currentUser?.id,
        }
      );
    }

    setAlertType('');
    setPhotoUri(null);
    setStatusText('ACTIVE');
  };

  const startEditing = (item: EmergencyAlert) => {
    setEditingId(Number(item.id));
    setAlertType(item.alert_type);
    setLocation(item.location);
    setStatusText(item.status || 'ACTIVE');
    setPhotoUri(item.photo_uri || null);
  };

  const handleDelete = (id: number) => {
    dispatchSliceAction(
      ['deleteAlertRequest', 'removeAlertRequest', 'deleteEmergencyRequest'],
      id
    );
  };

  if (!currentUser) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.authBox}>
          <Text style={styles.appTitle}>Community Emergency Assistant</Text>
          <Text style={styles.devCredit}>
            Developer: Mary Angel M. Amolato (Group 6)
          </Text>
          <Text style={styles.subtitle}>
            {isRegisterMode
              ? 'Register Resident & Emergency Contact'
              : 'Sign In to Dashboard'}
          </Text>

          {error && <Text style={styles.errorBanner}>{error}</Text>}

          {isRegisterMode && (
            <>
              <TextInput
                style={styles.input}
                placeholder="Full Name"
                value={name}
                onChangeText={setName}
              />
              <TextInput
                style={styles.input}
                placeholder="Blood Type (e.g. O+)"
                value={bloodType}
                onChangeText={setBloodType}
              />
              <TextInput
                style={styles.input}
                placeholder="Emergency Contact Phone (e.g. 09171234567)"
                value={emergencyContact}
                onChangeText={setEmergencyContact}
                keyboardType="phone-pad"
              />
            </>
          )}

          <TextInput
            style={styles.input}
            placeholder="Email Address"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TextInput
            style={styles.input}
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleAuthSubmit}
            disabled={authLoading}
          >
            {authLoading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.btnText}>
                {isRegisterMode ? 'REGISTER ACCOUNT' : 'LOGIN'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.linkBtn}
            onPress={() => setIsRegisterMode(!isRegisterMode)}
          >
            <Text style={styles.linkText}>
              {isRegisterMode
                ? 'Already have an account? Login here'
                : 'No account yet? Register here'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.dashboardContent}>
        <View style={styles.userCard}>
          <View style={styles.userTopRow}>
            <View>
              <Text style={styles.userName}>{currentUser.name}</Text>
              <Text style={styles.userMeta}>
                Blood Type: {currentUser.blood_type || 'O+'} | ICE:{' '}
                {currentUser.emergency_contact || '09171234567'}
              </Text>
            </View>
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.contactActionRow}>
            <TouchableOpacity style={styles.callBtn} onPress={handleCallContact}>
              <Text style={styles.btnText}>Call Contact</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.smsBtn} onPress={handleSmsLocation}>
              <Text style={styles.btnText}>SMS GPS Location</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.sensorCard}>
          <Text style={styles.sensorText}>
            Motion Sensor: {sensorReading.magnitude} g |{' '}
            {sensorReading.motionAlert ? 'HIGH MOTION ALERT' : 'Normal'}
          </Text>
        </View>

        {error && <Text style={styles.errorBanner}>{error}</Text>}
        {deviceError && <Text style={styles.warnBanner}>{deviceError}</Text>}

        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>
            {editingId ? `Update Alert #${editingId}` : 'Report Emergency Incident'}
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Emergency Type (e.g. Medical, Fire, Flood)"
            value={alertType}
            onChangeText={setAlertType}
          />

          <LocationCard
            label="GPS Location"
            value={location}
            onChangeText={setLocation}
            onFetchGPS={handleFetchGps}
            loadingGPS={loadingGPS}
            placeholder="Latitude, Longitude or Address"
          />

          <TouchableOpacity style={styles.cameraBtn} onPress={handleTakePhoto}>
            <Text style={styles.btnText}>
              {photoUri ? 'Retake Photo Evidence' : 'Capture Camera Evidence'}
            </Text>
          </TouchableOpacity>

          {photoUri && (
            <Image source={{ uri: photoUri }} style={styles.previewImage} />
          )}

          {editingId && (
            <TextInput
              style={styles.input}
              placeholder="Status (ACTIVE / RESOLVED)"
              value={statusText}
              onChangeText={setStatusText}
            />
          )}

          <TouchableOpacity
            style={editingId ? styles.updateBtn : styles.dangerBtn}
            onPress={handleSaveAlert}
            disabled={submitting}
          >
            <Text style={styles.btnText}>
              {submitting
                ? 'SAVING TO SUPABASE...'
                : editingId
                ? 'UPDATE ALERT'
                : 'SEND SOS & SAVE RECORD'}
            </Text>
          </TouchableOpacity>

          {editingId && (
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => {
                setEditingId(null);
                setAlertType('');
                setPhotoUri(null);
              }}
            >
              <Text style={styles.cancelText}>Cancel Edit</Text>
            </TouchableOpacity>
          )}
        </View>

        <Text style={styles.sectionTitle}>
          Saved Emergency Records ({alerts.length})
        </Text>

        {loading ? (
          <ActivityIndicator size="large" color="#D32F2F" style={{ marginTop: 20 }} />
        ) : (
          alerts.map((item: EmergencyAlert) => (
            <View key={String(item.id)} style={styles.alertCard}>
              <View style={styles.alertHeader}>
                <Text style={styles.alertTitle}>{item.alert_type}</Text>
                <Text
                  style={[
                    styles.badge,
                    item.status === 'RESOLVED'
                      ? styles.badgeResolved
                      : styles.badgeActive,
                  ]}
                >
                  {item.status || 'ACTIVE'}
                </Text>
              </View>
              <Text style={styles.alertLoc}>Location: {item.location}</Text>
              <Text style={styles.alertDate}>
                Reported: {formatAlertDate(item.created_at)}
              </Text>

              {item.photo_uri && (
                <Image source={{ uri: item.photo_uri }} style={styles.cardImage} />
              )}

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.editAction}
                  onPress={() => startEditing(item)}
                >
                  <Text style={styles.actionText}>Edit / Resolve</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.deleteAction}
                  onPress={() => handleDelete(Number(item.id))}
                >
                  <Text style={styles.actionText}>Delete</Text>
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
  container: { flex: 1, backgroundColor: '#F4F6F8' },
  authBox: { padding: 24, justifyContent: 'center', flexGrow: 1 },
  dashboardContent: { padding: 16, paddingTop: 40 },
  appTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#B71C1C',
    textAlign: 'center',
  },
  devCredit: {
    fontSize: 13,
    fontWeight: '600',
    color: '#00796B',
    textAlign: 'center',
    marginTop: 4,
  },
  subtitle: {
    fontSize: 15,
    color: '#555',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
  },
  errorBanner: {
    backgroundColor: '#FFEBEE',
    color: '#C62828',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
    textAlign: 'center',
  },
  warnBanner: {
    backgroundColor: '#FFF3E0',
    color: '#E65100',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
    textAlign: 'center',
  },
  sensorCard: {
    backgroundColor: '#E0F2F1',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  sensorText: {
    color: '#004D40',
    fontWeight: '700',
    fontSize: 13,
    textAlign: 'center',
  },
  input: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 15,
  },
  primaryBtn: {
    backgroundColor: '#1976D2',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  dangerBtn: {
    backgroundColor: '#D32F2F',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  updateBtn: {
    backgroundColor: '#EF6C00',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  cameraBtn: {
    backgroundColor: '#455A64',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  btnText: { color: '#FFF', fontWeight: 'bold', fontSize: 14 },
  linkBtn: { marginTop: 16, alignItems: 'center' },
  linkText: { color: '#1976D2', fontWeight: '600' },
  userCard: {
    backgroundColor: '#004D40',
    padding: 16,
    borderRadius: 10,
    marginBottom: 12,
  },
  userTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  userName: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  userMeta: { color: '#B2DFDB', fontSize: 13, marginTop: 2 },
  logoutBtn: {
    backgroundColor: '#00695C',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  logoutText: { color: '#FFF', fontWeight: 'bold' },
  contactActionRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  callBtn: {
    flex: 1,
    backgroundColor: '#2E7D32',
    padding: 11,
    borderRadius: 8,
    alignItems: 'center',
  },
  smsBtn: {
    flex: 1,
    backgroundColor: '#1565C0',
    padding: 11,
    borderRadius: 8,
    alignItems: 'center',
  },
  formCard: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 10,
    marginBottom: 18,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#212121',
  },
  previewImage: { width: '100%', height: 180, borderRadius: 8, marginBottom: 12 },
  cardImage: { width: '100%', height: 160, borderRadius: 8, marginTop: 8 },
  cancelBtn: { marginTop: 8, alignItems: 'center' },
  cancelText: { color: '#616161', fontWeight: '600' },
  alertCard: {
    backgroundColor: '#FFF',
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
    borderLeftWidth: 5,
    borderLeftColor: '#D32F2F',
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alertTitle: { fontSize: 16, fontWeight: 'bold', color: '#1A1A1A' },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    fontSize: 12,
    fontWeight: 'bold',
  },
  badgeActive: { backgroundColor: '#FFCDD2', color: '#B71C1C' },
  badgeResolved: { backgroundColor: '#C8E6C9', color: '#1B5E20' },
  alertLoc: { fontSize: 14, color: '#424242', marginTop: 4 },
  alertDate: { fontSize: 12, color: '#757575', marginTop: 2 },
  actionRow: { flexDirection: 'row', marginTop: 10, gap: 10 },
  editAction: {
    backgroundColor: '#1976D2',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  deleteAction: {
    backgroundColor: '#757575',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  actionText: { color: '#FFF', fontSize: 13, fontWeight: '600' },
});