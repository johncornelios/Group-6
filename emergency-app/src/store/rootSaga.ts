import { all, takeLatest, call, put } from 'redux-saga/effects';
import { PayloadAction } from '@reduxjs/toolkit';
import {
  fetchAlertsRequest,
  fetchAlertsSuccess,
  fetchAlertsFailure,
  createAlertRequest,
  createAlertSuccess,
  createAlertFailure,
  updateAlertRequest,
  updateAlertSuccess,
  updateAlertFailure,
  deleteAlertRequest,
  deleteAlertSuccess,
  deleteAlertFailure,
} from './emergencySlice';
import {
  fetchAlertsService,
  createAlertService,
  updateAlertService,
  deleteAlertService,
  CreateAlertPayload,
  UpdateAlertPayload,
  EmergencyAlertItem,
} from '../services/emergencyService';
import { EmergencyAlert } from '../types/emergency';

function toNumericId(id: string | number): number {
  if (typeof id === 'number' && Number.isFinite(id)) return id;
  const parsed = Number(id);
  if (Number.isFinite(parsed) && parsed > 0) return parsed;
  const digitsOnly = String(id).replace(/\D/g, '');
  if (digitsOnly.length > 0) {
    const tail = Number(digitsOnly.slice(-9));
    if (Number.isFinite(tail) && tail > 0) return tail;
  }
  return Math.floor(Date.now() % 1000000000);
}

function toEmergencyAlert(item: EmergencyAlertItem): EmergencyAlert {
  const raw = item as unknown as Record<string, unknown>;
  const locVal = raw.location;
  const labelVal = raw.label;

  let locString = 'Balulang, Cagayan de Oro City';
  if (typeof locVal === 'string' && locVal.trim().length > 0) {
    locString = locVal.trim();
  } else if (locVal && typeof locVal === 'object' && 'label' in locVal) {
    const nestedLabel = (locVal as { label?: unknown }).label;
    if (typeof nestedLabel === 'string' && nestedLabel.trim().length > 0) {
      locString = nestedLabel.trim();
    }
  } else if (typeof labelVal === 'string' && labelVal.trim().length > 0) {
    locString = labelVal.trim();
  }

  return {
    ...(raw as unknown as EmergencyAlert),
    id: toNumericId(item.id),
    alert_type: item.alert_type || 'SOS Emergency',
    location: locString,
    status: item.status || 'EMERGENCY',
    created_at: item.created_at || item.createdAt || new Date().toISOString(),
  };
}

function* handleFetchAlerts() {
  try {
    const data: EmergencyAlertItem[] = yield call(fetchAlertsService);
    const mapped: EmergencyAlert[] = Array.isArray(data)
      ? data.map(toEmergencyAlert)
      : [];
    yield put(fetchAlertsSuccess(mapped));
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to load emergency alerts.';
    yield put(fetchAlertsFailure(message));
  }
}

function* handleCreateAlert(action: PayloadAction<CreateAlertPayload>) {
  try {
    const created: EmergencyAlertItem = yield call(
      createAlertService,
      action.payload
    );
    yield put(createAlertSuccess(toEmergencyAlert(created)));
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to create emergency alert.';
    yield put(createAlertFailure(message));
  }
}

function* handleUpdateAlert(action: PayloadAction<UpdateAlertPayload>) {
  try {
    const updated: EmergencyAlertItem = yield call(
      updateAlertService,
      action.payload
    );
    yield put(updateAlertSuccess(toEmergencyAlert(updated)));
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to update emergency alert.';
    yield put(updateAlertFailure(message));
  }
}

function* handleDeleteAlert(action: PayloadAction<string | number>) {
  try {
    const deletedId: string = yield call(deleteAlertService, action.payload);
    yield put(deleteAlertSuccess(toNumericId(deletedId)));
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to delete emergency alert.';
    yield put(deleteAlertFailure(message));
  }
}

export function* rootSaga() {
  yield all([
    takeLatest(fetchAlertsRequest.type, handleFetchAlerts),
    takeLatest(createAlertRequest.type, handleCreateAlert),
    takeLatest(updateAlertRequest.type, handleUpdateAlert),
    takeLatest(deleteAlertRequest.type, handleDeleteAlert),
  ]);
}

export default rootSaga;