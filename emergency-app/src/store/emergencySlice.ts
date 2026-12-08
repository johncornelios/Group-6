import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  CreateAlertPayload,
  UpdateAlertPayload,
} from '../services/emergencyService';
import { EmergencyAlert } from '../types/emergency';

export interface EmergencyState {
  alerts: EmergencyAlert[];
  loading: boolean;
  submitting: boolean;
  error: string | null;
}

const initialState: EmergencyState = {
  alerts: [],
  loading: false,
  submitting: false,
  error: null,
};

const emergencySlice = createSlice({
  name: 'alertsState',
  initialState,
  reducers: {
    fetchAlertsRequest(state) {
      state.loading = true;
      state.error = null;
    },
    fetchAlertsSuccess(state, action: PayloadAction<EmergencyAlert[]>) {
      state.loading = false;
      state.alerts = action.payload;
    },
    fetchAlertsFailure(state, action: PayloadAction<string>) {
      state.loading = false;
      state.error = action.payload;
    },

    createAlertRequest(state, _action: PayloadAction<CreateAlertPayload>) {
      state.submitting = true;
      state.error = null;
    },
    createAlertSuccess(state, action: PayloadAction<EmergencyAlert>) {
      state.submitting = false;
      state.alerts = [action.payload, ...state.alerts];
    },
    createAlertFailure(state, action: PayloadAction<string>) {
      state.submitting = false;
      state.error = action.payload;
    },

    updateAlertRequest(state, _action: PayloadAction<UpdateAlertPayload>) {
      state.submitting = true;
      state.error = null;
    },
    updateAlertSuccess(state, action: PayloadAction<EmergencyAlert>) {
      state.submitting = false;
      state.alerts = state.alerts.map((item) =>
        String(item.id) === String(action.payload.id) ? action.payload : item
      );
    },
    updateAlertFailure(state, action: PayloadAction<string>) {
      state.submitting = false;
      state.error = action.payload;
    },

    deleteAlertRequest(state, _action: PayloadAction<number | string>) {
      state.submitting = true;
      state.error = null;
    },
    deleteAlertSuccess(state, action: PayloadAction<number | string>) {
      state.submitting = false;
      state.alerts = state.alerts.filter(
        (item) => String(item.id) !== String(action.payload)
      );
    },
    deleteAlertFailure(state, action: PayloadAction<string>) {
      state.submitting = false;
      state.error = action.payload;
    },
  },
});

export const {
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
} = emergencySlice.actions;

export default emergencySlice.reducer;