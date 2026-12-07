import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  EmergencyAlertRecord,
  LocationData,
  SensorReading,
} from '../../utils/emergencyHelpers';
import { SecureUserProfile } from '../../services/storageService';

export interface EmergencyContactItem {
  id: string;
  name: string;
  phone: string;
  relationship: string;
}

export interface EmergencyState {
  status: 'SAFE' | 'STANDBY' | 'EMERGENCY';
  userProfile: SecureUserProfile;
  contacts: EmergencyContactItem[];
  location: LocationData;
  sensorReading: SensorReading;
  sensorAvailable: boolean;
  evidenceUri: string | null;
  alerts: EmergencyAlertRecord[];
  permissionInfo: string;
  loading: boolean;
  error: string | null;
}

const initialState: EmergencyState = {
  status: 'SAFE',
  userProfile: {
    fullName: 'Juan Dela Cruz',
    bloodType: 'O+',
    medicalNotes: 'No known drug allergies',
  },
  contacts: [
    { id: '1', name: 'Barangay Rescue Hotline', phone: '09171234567', relationship: 'Responder' },
    { id: '2', name: 'Maria Dela Cruz', phone: '09187654321', relationship: 'Parent' },
  ],
  location: {
    latitude: null,
    longitude: null,
    label: 'Acquiring GPS location...',
    isFallback: true,
  },
  sensorReading: {
    x: 0,
    y: 0,
    z: 1,
    magnitude: 1.0,
    motionAlert: false,
  },
  sensorAvailable: true,
  evidenceUri: null,
  alerts: [],
  permissionInfo: 'Checking permissions...',
  loading: false,
  error: null,
};

const emergencySlice = createSlice({
  name: 'emergency',
  initialState,
  reducers: {
    initializeEmergencyRequest(state) {
      state.loading = true;
      state.error = null;
    },
    initializeEmergencySuccess(
      state,
      action: PayloadAction<{
        userProfile: SecureUserProfile;
        alerts: EmergencyAlertRecord[];
        location: LocationData;
        sensorAvailable: boolean;
        permissionInfo: string;
      }>
    ) {
      state.loading = false;
      state.userProfile = action.payload.userProfile;
      state.alerts = action.payload.alerts;
      state.location = action.payload.location;
      state.sensorAvailable = action.payload.sensorAvailable;
      state.permissionInfo = action.payload.permissionInfo;
    },
    refreshLocationRequest(state) {
      state.loading = true;
      state.error = null;
    },
    setLocationData(state, action: PayloadAction<LocationData>) {
      state.loading = false;
      state.location = action.payload;
    },
    updateSensorReading(state, action: PayloadAction<SensorReading>) {
      state.sensorReading = action.payload;
      if (action.payload.motionAlert && state.status === 'SAFE') {
        state.status = 'STANDBY';
      }
    },
    setSensorAvailable(state, action: PayloadAction<boolean>) {
      state.sensorAvailable = action.payload;
    },
    setEvidenceUri(state, action: PayloadAction<string | null>) {
      state.evidenceUri = action.payload;
    },
    triggerEmergencyRequest(
      state,
      action: PayloadAction<'SAFE' | 'STANDBY' | 'EMERGENCY'>
    ) {
      state.loading = true;
      state.status = action.payload;
      state.error = null;
    },
    alertSavedResult(
      state,
      action: PayloadAction<{ alerts: EmergencyAlertRecord[]; permissionInfo?: string }>
    ) {
      state.loading = false;
      state.alerts = action.payload.alerts;
      if (action.payload.permissionInfo) {
        state.permissionInfo = action.payload.permissionInfo;
      }
    },
    setPermissionInfo(state, action: PayloadAction<string>) {
      state.permissionInfo = action.payload;
    },
    setEmergencyError(state, action: PayloadAction<string | null>) {
      state.loading = false;
      state.error = action.payload;
    },
  },
});

export const {
  initializeEmergencyRequest,
  initializeEmergencySuccess,
  refreshLocationRequest,
  setLocationData,
  updateSensorReading,
  setSensorAvailable,
  setEvidenceUri,
  triggerEmergencyRequest,
  alertSavedResult,
  setPermissionInfo,
  setEmergencyError,
} = emergencySlice.actions;

export default emergencySlice.reducer;