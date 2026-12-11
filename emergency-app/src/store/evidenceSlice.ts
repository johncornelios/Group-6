import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { CloudEvidence } from "../services/evidenceService";

export type EvidenceUploadPayload = { id: string; uri: string; capturedAt: string | null };
type EvidenceState = {
  cloudRecords: CloudEvidence[];
  loading: boolean;
  syncing: boolean;
  error: string | null;
  lastSync: string | null;
};

const initialState: EvidenceState = {
  cloudRecords: [], loading: false, syncing: false, error: null, lastSync: null,
};

const evidenceSlice = createSlice({
  name: "evidence",
  initialState,
  reducers: {
    loadCloudEvidenceRequested(state) { state.loading = true; state.error = null; },
    loadCloudEvidenceSucceeded(state, action: PayloadAction<CloudEvidence[]>) {
      state.loading = false; state.cloudRecords = action.payload; state.lastSync = new Date().toISOString();
    },
    uploadEvidenceRequested(state, _action: PayloadAction<EvidenceUploadPayload>) { state.syncing = true; state.error = null; },
    uploadEvidenceSucceeded(state) { state.syncing = false; state.lastSync = new Date().toISOString(); },
    deleteCloudEvidenceRequested(state, _action: PayloadAction<string>) { state.loading = true; state.error = null; },
    deleteCloudEvidenceSucceeded(state, action: PayloadAction<string>) {
      state.loading = false; state.cloudRecords = state.cloudRecords.filter((item) => item.id !== action.payload);
    },
    evidenceOperationFailed(state, action: PayloadAction<string>) {
      state.loading = false; state.syncing = false; state.error = action.payload;
    },
  },
});

export const {
  loadCloudEvidenceRequested, loadCloudEvidenceSucceeded,
  uploadEvidenceRequested, uploadEvidenceSucceeded,
  deleteCloudEvidenceRequested, deleteCloudEvidenceSucceeded,
  evidenceOperationFailed,
} = evidenceSlice.actions;
export default evidenceSlice.reducer;
