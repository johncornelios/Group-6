import { call, put, select, takeLatest } from 'redux-saga/effects';
import { PayloadAction } from '@reduxjs/toolkit';
import {
  alertSavedResult,
  EmergencyState,
  initializeEmergencyRequest,
  initializeEmergencySuccess,
  refreshLocationRequest,
  setEmergencyError,
  setLocationData,
  setSensorAvailable,
  triggerEmergencyRequest,
} from './emergencySlice';
import {
  getOfflineAlerts,
  getSecureUserProfile,
  markAlertAsSynced,
  saveAlertToOfflineQueue,
  saveSecureUserProfile,
} from '../../services/storageService';
import {
  ensureLocationPermission,
  getCurrentLocationLabel,
} from '../../services/locationService';
import { checkAccelerometerAvailable } from '../../services/sensorService';
import { pushAlertToSupabase } from '../../services/emergencyService';
import { EmergencyAlertRecord, LocationData } from '../../utils/emergencyHelpers';

function* handleInitializeEmergency() {
  try {
    const profile: Awaited<ReturnType<typeof getSecureUserProfile>> = yield call(
      getSecureUserProfile
    );
    yield call(saveSecureUserProfile, profile);

    const perm: Awaited<ReturnType<typeof ensureLocationPermission>> = yield call(
      ensureLocationPermission
    );
    const location: LocationData = yield call(getCurrentLocationLabel);
    const sensorAvailable: boolean = yield call(checkAccelerometerAvailable);
    const alerts: EmergencyAlertRecord[] = yield call(getOfflineAlerts);

    yield put(
      initializeEmergencySuccess({
        userProfile: profile,
        alerts,
        location,
        sensorAvailable,
        permissionInfo: perm.message,
      })
    );
  } catch (err) {
    yield put(
      setEmergencyError(err instanceof Error ? err.message : 'Initialization failed')
    );
  }
}

function* handleRefreshLocation() {
  try {
    const location: LocationData = yield call(getCurrentLocationLabel);
    yield put(setLocationData(location));
  } catch {
    yield put(setEmergencyError('Could not refresh GPS location.'));
  }
}

function* handleTriggerEmergency(action: PayloadAction<'SAFE' | 'STANDBY' | 'EMERGENCY'>) {
  try {
    const state: EmergencyState = yield select((root: { emergency: EmergencyState }) => root.emergency);
    const latestLocation: LocationData = yield call(getCurrentLocationLabel);
    yield put(setLocationData(latestLocation));

    const record: EmergencyAlertRecord = {
      id: `${Date.now()}`,
      userName: state.userProfile.fullName,
      status: action.payload,
      location: latestLocation,
      sensor: state.sensorReading,
      evidenceUri: state.evidenceUri,
      createdAt: new Date().toISOString(),
      synced: false,
    };

    // 1. Always save locally first (offline-first availability)
    let updatedAlerts: EmergencyAlertRecord[] = yield call(saveAlertToOfflineQueue, record);

    // 2. Attempt Supabase sync
    const uploaded: boolean = yield call(pushAlertToSupabase, record);
    if (uploaded) {
      updatedAlerts = yield call(markAlertAsSynced, record.id);
      yield put(
        alertSavedResult({
          alerts: updatedAlerts,
          permissionInfo: 'Alert saved locally & synced to Supabase.',
        })
      );
    } else {
      yield put(
        alertSavedResult({
          alerts: updatedAlerts,
          permissionInfo: 'Saved offline (no network or Supabase not yet configured).',
        })
      );
    }
  } catch (err) {
    yield put(
      setEmergencyError(err instanceof Error ? err.message : 'Failed to process alert')
    );
  }
}

export function* emergencySaga() {
  yield takeLatest(initializeEmergencyRequest.type, handleInitializeEmergency);
  yield takeLatest(refreshLocationRequest.type, handleRefreshLocation);
  yield takeLatest(triggerEmergencyRequest.type, handleTriggerEmergency);
}