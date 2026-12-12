import type { EmergencyReport } from "../services/emergencyReportService";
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
  SYNC_QUEUE_SUCCESS,
} from "./emergencyActions";

export interface EmergencyState {
  reports: EmergencyReport[];
  loading: boolean;
  error: string | null;
  pending: number;            // reports waiting to sync (offline queue)
  lastQueued: boolean;        // true if the last SOS was only saved on the phone
  queueReason: string | null; // why it could not be saved to Supabase
}

const initialState: EmergencyState = {
  reports: [],
  loading: false,
  error: null,
  pending: 0,
  lastQueued: false,
  queueReason: null,
};

export default function emergencyReducer(
  state: EmergencyState = initialState,
  action: any
): EmergencyState {
  switch (action.type) {
    case CREATE_REPORT_REQUEST:
      return { ...state, loading: true, error: null, lastQueued: false, queueReason: null };

    case FETCH_REPORTS_REQUEST:
    case UPDATE_STATUS_REQUEST:
    case DELETE_REPORT_REQUEST:
      return { ...state, loading: true, error: null };

    case FETCH_REPORTS_SUCCESS:
      return { ...state, loading: false, reports: action.payload };

    case CREATE_REPORT_SUCCESS:
      return { ...state, loading: false, reports: [action.payload, ...state.reports] };

    case REPORT_QUEUED:
      return {
        ...state,
        loading: false,
        error: null,
        lastQueued: true,
        pending: action.payload.count,
        queueReason: action.payload.reason,
      };

    case SYNC_QUEUE_SUCCESS:
      return {
        ...state,
        reports: [...action.payload.created, ...state.reports],
        pending: action.payload.pending,
      };

    case UPDATE_STATUS_SUCCESS:
      return {
        ...state,
        loading: false,
        reports: state.reports.map((r) =>
          r.id === action.payload.id ? action.payload : r
        ),
      };

    case DELETE_REPORT_SUCCESS:
      return {
        ...state,
        loading: false,
        reports: state.reports.filter((r) => r.id !== action.payload),
      };

    case REPORT_FAILURE:
      return { ...state, loading: false, error: action.payload };

    default:
      return state;
  }
}