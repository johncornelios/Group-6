import { call, put, takeEvery, takeLatest, takeLeading } from "redux-saga/effects";
import {
  getEmergencyReports,
  createEmergencyReport,
  updateReportStatus,
  deleteEmergencyReport,
} from "../services/emergencyReportService";
import { enqueueReport, getQueue, removeFromQueue } from "../services/offlineQueue";
import {
  FETCH_REPORTS_REQUEST,
  FETCH_REPORTS_SUCCESS,
  CREATE_REPORT_REQUEST,
  CREATE_REPORT_SUCCESS,
  UPDATE_STATUS_REQUEST,
  UPDATE_STATUS_SUCCESS,
  DELETE_REPORT_REQUEST,
  DELETE_REPORT_SUCCESS,
  REPORT_FAILURE,
  REPORT_QUEUED,
  SYNC_QUEUE_REQUEST,
  SYNC_QUEUE_SUCCESS,
} from "./emergencyActions";
import { uploadEvidence } from "@/services/emergencyService";

function* fetchReportsWorker(): any {
  try {
    const reports = yield call(getEmergencyReports);
    yield put({ type: FETCH_REPORTS_SUCCESS, payload: reports });
  } catch (e: any) {
    yield put({ type: REPORT_FAILURE, payload: e.message });
  }
}

// Uploads evidence photos first, then inserts the report
function* saveWithEvidence(payload: any): any {
  let data = payload;
  if (data.evidence?.length) {
    const evidence = yield call(uploadEvidence, data.evidence);
    data = { ...data, evidence };
  }
  return yield call(createEmergencyReport, data);
}

// If Supabase fails, save on the phone (offline queue)
function* createReportWorker(action: any): any {
  try {
    const report = yield call(saveWithEvidence, action.payload);
    yield put({ type: CREATE_REPORT_SUCCESS, payload: report });
  } catch (e: any) {
    try {
      const count = yield call(enqueueReport, action.payload);
      yield put({
        type: REPORT_QUEUED,
        payload: { count, reason: e?.message ?? "Unknown error" },
      });
    } catch {
      yield put({ type: REPORT_FAILURE, payload: e?.message ?? "Unknown error" });
    }
  }
}

// Sends every waiting report to Supabase, and removes only the ones that succeeded
function* syncQueueWorker(): any {
  const queue = yield call(getQueue);

  if (queue.length === 0) {
    yield put({ type: SYNC_QUEUE_SUCCESS, payload: { created: [], pending: 0 } });
    return;
  }

  const created: any[] = [];
  const syncedIds: string[] = [];

  for (const item of queue) {
    try {
      const { client_id, ...payload } = item;
      const report = yield call(saveWithEvidence, payload);
      created.push(report);
      syncedIds.push(client_id);
    } catch {
      // stays in the queue for the next sync
    }
  }

  const pending = yield call(removeFromQueue, syncedIds);
  yield put({ type: SYNC_QUEUE_SUCCESS, payload: { created, pending } });
}

function* updateStatusWorker(action: any): any {
  try {
    const { id, status } = action.payload;
    const report = yield call(updateReportStatus, id, status);
    yield put({ type: UPDATE_STATUS_SUCCESS, payload: report });
  } catch (e: any) {
    yield put({ type: REPORT_FAILURE, payload: e.message });
  }
}

function* deleteReportWorker(action: any): any {
  try {
    yield call(deleteEmergencyReport, action.payload);
    yield put({ type: DELETE_REPORT_SUCCESS, payload: action.payload });
  } catch (e: any) {
    yield put({ type: REPORT_FAILURE, payload: e.message });
  }
}

export default function* emergencySaga() {
  yield takeLatest(FETCH_REPORTS_REQUEST, fetchReportsWorker);
  yield takeEvery(CREATE_REPORT_REQUEST, createReportWorker);
  yield takeLeading(SYNC_QUEUE_REQUEST, syncQueueWorker);
  yield takeEvery(UPDATE_STATUS_REQUEST, updateStatusWorker);
  yield takeEvery(DELETE_REPORT_REQUEST, deleteReportWorker);
}