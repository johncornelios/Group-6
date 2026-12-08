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
  triggerEmergencyRequest,
} from './emergency/emergencySlice';
import {
  getOfflineAlerts,
  getSecureUserProfile,
  markAlertAsSynced,
  saveAlertToOfflineQueue,
  saveSecureUserProfile,
} from '../services/storageService';
import {
  ensureLocationPermission,
  getCurrentLocationLabel,
} from '../services/locationService';
import { checkAccelerometerAvailable } from '../services/sensorService';
import {
  createEmergencyAlertService,
  fetchEmergencyAlertsService,
} from '../services/emergencyService';
import { EmergencyAlertRecord, LocationData } from '../services/deviceHelpers';

function* handleInitializeEmergency(): Generator<any, void, any> {
  try {
    const profile = yield call(getSecureUserProfile);
    yield call(saveSecureUserProfile, profile);

    const perm = yield call(ensureLocationPermission);
    const location: LocationData = yield call(getCurrentLocationLabel);
    const sensorAvailable: boolean = yield call(checkAccelerometerAvailable);
    const alerts: EmergencyAlertRecord[] = yield call(getOfflineAlerts);
    yield call(fetchEmergencyAlertsService);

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
      setEmergencyError(
        err instanceof Error ? err.message : 'Initialization failed'
      )
    );
  }
}

function* handleRefreshLocation(): Generator<any, void, any> {
  try {
    const location: LocationData = yield call(getCurrentLocationLabel);
    yield put(setLocationData(location));
  } catch {
    yield put(setEmergencyError('Could not refresh GPS location.'));
  }
}

function* handleAlertAction(
  action: PayloadAction<'SAFE' | 'STANDBY' | 'EMERGENCY'>
): Generator<any, void, any> {
  try {
    const state: EmergencyState = yield select(
      (root: { emergency: EmergencyState }) => root.emergency
    );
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

    let updatedAlerts: EmergencyAlertRecord[] = yield call(
      saveAlertToOfflineQueue,
      record
    );

    const uploaded: boolean = yield call(createEmergencyAlertService, record);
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
          permissionInfo: 'Saved offline in AsyncStorage.',
        })
      );
    }
  } catch (err) {
    yield put(
      setEmergencyError(
        err instanceof Error ? err.message : 'Failed to process alert'
      )
    );
  }
}

export function* emergencySaga(): Generator<any, void, any> {
  yield takeLatest(initializeEmergencyRequest.type, handleInitializeEmergency);
  yield takeLatest(refreshLocationRequest.type, handleRefreshLocation);
  yield takeLatest(triggerEmergencyRequest.type, handleAlertAction);
}