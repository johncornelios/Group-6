
import { call, put, takeLatest } from "redux-saga/effects";
import type { PayloadAction } from "@reduxjs/toolkit";

import {
  getCloudIncidents,
  createCloudIncident,
  updateCloudIncidentStatus,
  deleteCloudIncident,
  NewIncident,
  CloudIncident,
} from "../services/incidentService";

import {
  fetchIncidentsRequest,
  fetchIncidentsSuccess,
  createIncidentRequest,
  createIncidentSuccess,
  updateIncidentStatusRequest,
  updateIncidentStatusSuccess,
  deleteIncidentRequest,
  deleteIncidentSuccess,
  incidentsFailure,
} from "./incidentsSlice";

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Something went wrong with the incident request.";
}

function* fetchIncidentsWorker(): Generator<any, void, CloudIncident[]> {
  try {
    const incidents = yield call(getCloudIncidents);
    yield put(fetchIncidentsSuccess(incidents));
  } catch (error) {
    yield put(incidentsFailure(getErrorMessage(error)));
  }
}

function* createIncidentWorker(
  action: PayloadAction<NewIncident>
): Generator<any, void, CloudIncident> {
  try {
    const incident = yield call(createCloudIncident, action.payload);
    yield put(createIncidentSuccess(incident));
  } catch (error) {
    yield put(incidentsFailure(getErrorMessage(error)));
  }
}

function* updateIncidentWorker(
  action: PayloadAction<{ id: string; status: string }>
): Generator<any, void, CloudIncident> {
  try {
    const incident = yield call(
      updateCloudIncidentStatus,
      action.payload.id,
      action.payload.status
    );
    yield put(updateIncidentStatusSuccess(incident));
  } catch (error) {
    yield put(incidentsFailure(getErrorMessage(error)));
  }
}

function* deleteIncidentWorker(
  action: PayloadAction<string>
): Generator<any, void, void> {
  try {
    yield call(deleteCloudIncident, action.payload);
    yield put(deleteIncidentSuccess(action.payload));
  } catch (error) {
    yield put(incidentsFailure(getErrorMessage(error)));
  }
}

export default function* incidentsSaga(): Generator {
  yield takeLatest(fetchIncidentsRequest.type, fetchIncidentsWorker);
  yield takeLatest(createIncidentRequest.type, createIncidentWorker);
  yield takeLatest(updateIncidentStatusRequest.type, updateIncidentWorker);
  yield takeLatest(deleteIncidentRequest.type, deleteIncidentWorker);
}
