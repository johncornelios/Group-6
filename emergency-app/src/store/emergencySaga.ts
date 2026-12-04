import { call, put, takeLatest } from 'redux-saga/effects';
import {
  createEmergencyAlertService,
  fetchEmergencyAlertsService,
} from '../services/emergencyService';
import { EmergencyAlert } from '../types/emergency';
import {
  CreateAlertRequestAction,
  EMERGENCY_ACTIONS,
} from './emergencySlice';

function* handleFetchAlerts() {
  try {
    const alerts: EmergencyAlert[] = yield call(fetchEmergencyAlertsService);
    yield put({
      type: EMERGENCY_ACTIONS.FETCH_ALERTS_SUCCESS,
      payload: alerts,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load emergency alerts';
    yield put({
      type: EMERGENCY_ACTIONS.FETCH_ALERTS_FAILURE,
      error: message,
    });
  }
}

function* handleCreateAlert(action: CreateAlertRequestAction) {
  try {
    const created: EmergencyAlert = yield call(createEmergencyAlertService, action.payload);
    yield put({
      type: EMERGENCY_ACTIONS.CREATE_ALERT_SUCCESS,
      payload: created,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to send emergency alert';
    yield put({
      type: EMERGENCY_ACTIONS.CREATE_ALERT_FAILURE,
      error: message,
    });
  }
}

export function* emergencySaga() {
  yield takeLatest(EMERGENCY_ACTIONS.FETCH_ALERTS_REQUEST, handleFetchAlerts);
  yield takeLatest(EMERGENCY_ACTIONS.CREATE_ALERT_REQUEST, handleCreateAlert);
}