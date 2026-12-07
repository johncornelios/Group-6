import { createSlice, PayloadAction, UnknownAction } from '@reduxjs/toolkit';
import { EmergencyAlert } from '../types/emergency';
import {
  CreateAlertPayload,
  UpdateAlertPayload,
} from '../services/emergencyService';

export interface AlertState {
  alerts: EmergencyAlert[];
  loading: boolean;
  submitting: boolean;
  error: string | null;
}

const initialState: AlertState = {
  alerts: [],
  loading: false,
  submitting: false,
  error: null,
};

const emergencySlice = createSlice({
  name: 'alerts',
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
        item.id === action.payload.id ? action.payload : item
      );
    },
    updateAlertFailure(state, action: PayloadAction<string>) {
      state.submitting = false;
      state.error = action.payload;
    },

    deleteAlertRequest(state, _action: PayloadAction<number>) {
      state.submitting = true;
      state.error = null;
    },
    deleteAlertSuccess(state, action: PayloadAction<number>) {
      state.submitting = false;
      state.alerts = state.alerts.filter((item) => item.id !== action.payload);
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

export const emergencyReducer = emergencySlice.reducer as unknown as (
  state: AlertState | undefined,
  action: UnknownAction
) => AlertState;

export default emergencySlice.reducer;