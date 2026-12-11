import { call, put, takeLatest } from "redux-saga/effects";
import type { PayloadAction } from "@reduxjs/toolkit";
import {
  deleteCloudEvidence, getCloudEvidence, uploadEvidenceToSupabase,
  type CloudEvidence,
} from "../services/evidenceService";
import {
  deleteCloudEvidenceRequested, deleteCloudEvidenceSucceeded,
  evidenceOperationFailed, loadCloudEvidenceRequested,
  loadCloudEvidenceSucceeded, uploadEvidenceRequested,
  uploadEvidenceSucceeded, type EvidenceUploadPayload,
} from "./evidenceSlice";

function* loadEvidenceWorker() {
  try {
    const records: CloudEvidence[] = yield call(getCloudEvidence);
    yield put(loadCloudEvidenceSucceeded(records));
  } catch (error) {
    yield put(evidenceOperationFailed(error instanceof Error ? error.message : "Unable to load cloud evidence."));
  }
}

function* uploadEvidenceWorker(action: PayloadAction<EvidenceUploadPayload>) {
  try {
    yield call(uploadEvidenceToSupabase, action.payload);
    yield put(uploadEvidenceSucceeded());
    yield put(loadCloudEvidenceRequested());
  } catch (error) {
    yield put(evidenceOperationFailed(error instanceof Error ? error.message : "Unable to upload evidence."));
  }
}

function* deleteEvidenceWorker(action: PayloadAction<string>) {
  try {
    yield call(deleteCloudEvidence, action.payload);
    yield put(deleteCloudEvidenceSucceeded(action.payload));
  } catch (error) {
    yield put(evidenceOperationFailed(error instanceof Error ? error.message : "Unable to delete cloud evidence."));
  }
}

export default function* evidenceSaga() {
  yield takeLatest(loadCloudEvidenceRequested.type, loadEvidenceWorker);
  yield takeLatest(uploadEvidenceRequested.type, uploadEvidenceWorker);
  yield takeLatest(deleteCloudEvidenceRequested.type, deleteEvidenceWorker);
}
