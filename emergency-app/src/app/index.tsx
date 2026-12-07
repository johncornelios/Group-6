import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Accelerometer } from 'expo-sensors';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../store/rootReducer';
import {
  alertSavedResult,
  refreshLocationRequest,
  setEvidenceUri,
  setLocationData,
  setPermissionInfo,
  setSensorAvailable,
  triggerEmergencyRequest,
  updateSensorReading,
} from '../store/emergency/emergencySlice';
import {
  calculateAccelerationMagnitude,
  EmergencyAlertRecord,
  isSignificantMotion,
} from '../services/deviceHelpers';
import { pushAlertToSupabase } from '../services/emergencyService';
import { StatusCard } from '../components/StatusCard';
import { EmergencyButton } from '../components/EmergencyButton';
import { EvidenceCard } from '../components/EvidenceCard';

const ALERTS_STORAGE_KEY = '@group6_emergency_alerts';

export default function IndexScreen() {
  const dispatch = useDispatch();

  const {
    status,
    userProfile,
    location,
    sensorReading,
    sensorAvailable,
    evidenceUri,
    alerts,
    permissionInfo,
    loading,
    error,
  } = useSelector((state: RootState) => state.emergency);

  const [cameraModalVisible, setCameraModalVisible] = useState<boolean>(false);
  const [showSavedAlerts, setShowSavedAlerts] = useState<boolean>(false);
  const cameraRef = useRef<CameraView | null>(null);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  useEffect(() => {
    let isMounted = true;
    let sensorSub: ReturnType<typeof Accelerometer.addListener> | undefined;

    (async () => {
      try {
        const raw = await AsyncStorage.getItem(ALERTS_STORAGE_KEY);
        if (raw && isMounted) {
          const parsed = JSON.parse(raw) as EmergencyAlertRecord[];
          dispatch(alertSavedResult({ alerts: parsed }));
        }
      } catch {
        // Ignore storage read error
      }

      const locPerm = await Location.requestForegroundPermissionsAsync();
      if (isMounted) {
        dispatch(
          setPermissionInfo(
            locPerm.granted
              ? 'Location permission granted.'
              : 'Location permission denied — fallback location active.'
          )
        );
      }

      if (locPerm.granted) {
        try {
          const pos = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          if (isMounted) {
            dispatch(
              setLocationData({
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
                label: `GPS: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`,
                isFallback: false,
              })
            );
          }
        } catch {
          if (isMounted) {
            dispatch(
              setLocationData({
                latitude: null,
                longitude: null,
                label: 'GPS signal unavailable — fallback active',
                isFallback: true,
              })
            );
          }
        }
      } else if (isMounted) {
        dispatch(
          setLocationData({
            latitude: null,
            longitude: null,
            label: 'Fallback Location: Community Zone',
            isFallback: true,
          })
        );
      }

      const accelAvailable = await Accelerometer.isAvailableAsync();
      if (isMounted) {
        dispatch(setSensorAvailable(accelAvailable));
      }

      if (accelAvailable) {
        Accelerometer.setUpdateInterval(400);
        sensorSub = Accelerometer.addListener(({ x, y, z }) => {
          const magnitude = calculateAccelerationMagnitude(x, y, z);
          const motionAlert = isSignificantMotion(magnitude);
          if (isMounted) {
            dispatch(updateSensorReading({ x, y, z, magnitude, motionAlert }));
          }
        });
      }
    })();

    return () => {
      isMounted = false;
      if (sensorSub) {
        sensorSub.remove();
      }
    };
  }, [dispatch]);

  const handleDispatchAlert = async (nextStatus: 'SAFE' | 'EMERGENCY') => {
    dispatch(triggerEmergencyRequest(nextStatus));

    const record: EmergencyAlertRecord = {
      id: `${Date.now()}`,
      userName: userProfile.fullName,
      status: nextStatus,
      location,
      sensor: sensorReading,
      evidenceUri,
      createdAt: new Date().toISOString(),
      synced: false,
    };

    const nextList = [record, ...alerts];
    await AsyncStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(nextList));

    const synced = await pushAlertToSupabase(record);
    const finalized = synced
      ? nextList.map((item) =>
          item.id === record.id ? { ...item, synced: true } : item
        )
      : nextList;

    await AsyncStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(finalized));
    dispatch(
      alertSavedResult({
        alerts: finalized,
        permissionInfo: synced
          ? 'Alert saved locally & synced to Supabase.'
          : 'Alert saved offline in AsyncStorage.',
      })
    );
  };

  const handleOpenCamera = async () => {
    if (!cameraPermission?.granted) {
      const res = await requestCameraPermission();
      if (!res.granted) {
        Alert.alert('Permission Needed', 'Camera access was denied.');
        return;
      }
    }
    setCameraModalVisible(true);
  };

  const handleTakePhoto = async () => {
    if (!cameraRef.current) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.6 });
      if (photo?.uri) {
        dispatch(setEvidenceUri(photo.uri));
      }
      setCameraModalVisible(false);
    } catch {
      Alert.alert('Camera Error', 'Could not capture photo.');
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.banner}>{permissionInfo}</Text>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <StatusCard
          status={status}
          userName={userProfile.fullName}
          bloodType={userProfile.bloodType}
          sensorReading={sensorReading}
          sensorAvailable={sensorAvailable}
        />

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Current Location</Text>
          <Text style={styles.cardBody}>{location.label}</Text>
          <TouchableOpacity
            style={styles.smallBtn}
            onPress={() => dispatch(refreshLocationRequest())}
          >
            <Text style={styles.smallBtnText}>Refresh GPS</Text>
          </TouchableOpacity>
        </View>

        <EmergencyButton
          label={loading ? 'SENDING...' : 'TRIGGER EMERGENCY ALERT'}
          variant="primary"
          disabled={loading}
          onPress={() => handleDispatchAlert('EMERGENCY')}
        />

        <EmergencyButton
          label="MARK SAFE"
          variant="success"
          disabled={loading}
          onPress={() => handleDispatchAlert('SAFE')}
        />

        <EvidenceCard
          evidenceUri={evidenceUri}
          onCapturePress={handleOpenCamera}
          onClearPress={() => {
            dispatch(setEvidenceUri(null));
          }}
        />

        <TouchableOpacity
          style={styles.smallBtn}
          onPress={() => Linking.openURL('tel:09171234567')}
        >
          <Text style={styles.smallBtnText}>Call Emergency Hotline</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.historyBtn}
          onPress={() => setShowSavedAlerts((prev) => !prev)}
        >
          <Text style={styles.historyBtnText}>
            {showSavedAlerts ? 'Hide' : 'Show'} Saved Alerts ({alerts.length})
          </Text>
        </TouchableOpacity>

        {showSavedAlerts &&
          alerts.map((item) => (
            <View key={item.id} style={styles.card}>
              <Text style={styles.cardTitle}>
                {item.status} • {item.synced ? 'Synced' : 'Offline'}
              </Text>
              <Text style={styles.cardBody}>{item.location.label}</Text>
            </View>
          ))}
      </ScrollView>

      <Modal visible={cameraModalVisible} animationType="slide">
        <View style={styles.cameraContainer}>
          <CameraView ref={cameraRef} style={styles.camera} facing="back" />
          <View style={styles.cameraControls}>
            <TouchableOpacity style={styles.snapBtn} onPress={handleTakePhoto}>
              <Text style={styles.snapText}>Take Photo</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setCameraModalVisible(false)}
            >
              <Text style={styles.cancelText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  scrollContent: { padding: 14, paddingBottom: 32 },
  banner: {
    backgroundColor: '#DBEAFE',
    color: '#1E3A8A',
    padding: 10,
    borderRadius: 8,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 12,
  },
  errorBox: {
    backgroundColor: '#FEE2E2',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  errorText: { color: '#991B1B', fontSize: 12, fontWeight: '600' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    elevation: 2,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#111827' },
  cardBody: { fontSize: 13, color: '#374151', marginTop: 4 },
  smallBtn: {
    backgroundColor: '#1D4ED8',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 8,
  },
  smallBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  historyBtn: {
    backgroundColor: '#E5E7EB',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  historyBtnText: { color: '#111827', fontWeight: '700', fontSize: 13 },
  cameraContainer: { flex: 1, backgroundColor: '#000000' },
  camera: { flex: 1 },
  cameraControls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 20,
    backgroundColor: '#111827',
  },
  snapBtn: { backgroundColor: '#DC2626', padding: 14, borderRadius: 8 },
  snapText: { color: '#FFFFFF', fontWeight: '700' },
  cancelBtn: { backgroundColor: '#4B5563', padding: 14, borderRadius: 8 },
  cancelText: { color: '#FFFFFF', fontWeight: '700' },
});