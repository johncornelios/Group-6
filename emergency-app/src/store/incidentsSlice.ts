
import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { CloudIncident, NewIncident } from "../services/incidentService";

type IncidentsState = {
  items: CloudIncident[];
  loading: boolean;
  saving: boolean;
  error: string | null;
};

const initialState: IncidentsState = {
  items: [],
  loading: false,
  saving: false,
  error: null,
};

const incidentsSlice = createSlice({
  name: "incidents",
  initialState,
  reducers: {
    fetchIncidentsRequest(state) {
      state.loading = true;
      state.error = null;
    },
    fetchIncidentsSuccess(state, action: PayloadAction<CloudIncident[]>) {
      state.loading = false;
      state.items = action.payload;
    },
    createIncidentRequest(state, _action: PayloadAction<NewIncident>) {
      state.saving = true;
      state.error = null;
    },
    createIncidentSuccess(state, action: PayloadAction<CloudIncident>) {
      state.saving = false;
      state.items.unshift(action.payload);
    },
    updateIncidentStatusRequest(
      state,
      _action: PayloadAction<{ id: string; status: string }>
    ) {
      state.error = null;
    },
    updateIncidentStatusSuccess(state, action: PayloadAction<CloudIncident>) {
      const index = state.items.findIndex(
        item => item.id === action.payload.id
      );

      if (index !== -1) {
        state.items[index] = action.payload;
      }
    },
    deleteIncidentRequest(state, _action: PayloadAction<string>) {
      state.error = null;
    },
    deleteIncidentSuccess(state, action: PayloadAction<string>) {
      state.items = state.items.filter(
        item => item.id !== action.payload
      );
    },
    incidentsFailure(state, action: PayloadAction<string>) {
      state.loading = false;
      state.saving = false;
      state.error = action.payload;
    },
    clearIncidentError(state) {
      state.error = null;
    },
  },
});

export const {
  fetchIncidentsRequest,
  fetchIncidentsSuccess,
  createIncidentRequest,
  createIncidentSuccess,
  updateIncidentStatusRequest,
  updateIncidentStatusSuccess,
  deleteIncidentRequest,
  deleteIncidentSuccess,
  incidentsFailure,
  clearIncidentError,
} = incidentsSlice.actions;

export default incidentsSlice.reducer;
