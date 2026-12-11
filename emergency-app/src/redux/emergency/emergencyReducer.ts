
import {
  FETCH_REPORTS,
  FETCH_REPORTS_SUCCESS,
  FETCH_REPORTS_FAILURE,
  CREATE_REPORT_SUCCESS,
  CREATE_REPORT_FAILURE,
} from "./emergencyActions";

import type { EmergencyReport } from
  "../../services/emergencyReportService";

interface EmergencyState {
  reports: EmergencyReport[];
  loading: boolean;
  error: string | null;
}

const initialState: EmergencyState = {
  reports: [],
  loading: false,
  error: null,
};

export default function emergencyReducer(
  state = initialState,
  action: any
): EmergencyState {
  switch (action.type) {
    case FETCH_REPORTS:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case FETCH_REPORTS_SUCCESS:
      return {
        ...state,
        loading: false,
        reports: action.payload,
      };

    case FETCH_REPORTS_FAILURE:
    case CREATE_REPORT_FAILURE:
      return {
        ...state,
        loading: false,
        error: action.payload,
      };

    case CREATE_REPORT_SUCCESS:
      return {
        ...state,
        loading: false,
        reports: [
          action.payload,
          ...state.reports,
        ],
        error: null,
      };

    default:
      return state;
  }
}
