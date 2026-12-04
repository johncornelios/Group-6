import { call, put, takeLatest } from 'redux-saga/effects';
import {
  createEmergencyAlert,
  deleteEmergencyAlert,
  fetchEmergencyAlerts,
  updateEmergencyAlert,
} from '../services/emergencyService';
import { ALERT_ACTIONS } from './alertReducer';

function* fetchAlertsWorker(): Generator<any, void, any> {
  try {
    const result = yield call(fetchEmergencyAlerts);
    yield put({ type: ALERT_ACTIONS.FETCH_SUCCESS, payload: result });
  } catch (err: any) {
    yield put({
      type: ALERT_ACTIONS.FETCH_FAILURE,
      payload: err?.message || 'Failed to fetch emergency alerts.',
    });
  }
}

function* createAlertWorker(action: any): Generator<any, void, any> {
  try {
    const created = yield call(createEmergencyAlert, action.payload);
    yield put({ type: ALERT_ACTIONS.CREATE_SUCCESS, payload: created });
  } catch (err: any) {
    yield put({
      type: ALERT_ACTIONS.CREATE_FAILURE,
      payload: err?.message || 'Failed to create emergency alert.',
    });
  }
}

function* updateAlertWorker(action: any): Generator<any, void, any> {
  try {
    const updated = yield call(
      updateEmergencyAlert,
      action.payload.id,
      action.payload.updates
    );
    yield put({ type: ALERT_ACTIONS.UPDATE_SUCCESS, payload: updated });
  } catch (err: any) {
    yield put({
      type: ALERT_ACTIONS.UPDATE_FAILURE,
      payload: err?.message || 'Failed to update emergency alert.',
    });
  }
}

function* deleteAlertWorker(action: any): Generator<any, void, any> {
  try {
    yield call(deleteEmergencyAlert, action.payload);
    yield put({ type: ALERT_ACTIONS.DELETE_SUCCESS, payload: action.payload });
  } catch (err: any) {
    yield put({
      type: ALERT_ACTIONS.DELETE_FAILURE,
      payload: err?.message || 'Failed to delete emergency alert.',
    });
  }
}

export function* rootAlertSaga(): Generator<any, void, any> {
  yield takeLatest(ALERT_ACTIONS.FETCH_REQUEST, fetchAlertsWorker);
  yield takeLatest(ALERT_ACTIONS.CREATE_REQUEST, createAlertWorker);
  yield takeLatest(ALERT_ACTIONS.UPDATE_REQUEST, updateAlertWorker);
  yield takeLatest(ALERT_ACTIONS.DELETE_REQUEST, deleteAlertWorker);
}