import { CreateAlertPayload, EmergencyAlert } from '../types/emergency';

export interface EmergencyState {
  alerts: EmergencyAlert[];
  loading: boolean;
  submitting: boolean;
  error: string | null;
}

export const initialEmergencyState: EmergencyState = {
  alerts: [],
  loading: false,
  submitting: false,
  error: null,
};

export const EMERGENCY_ACTIONS = {
  FETCH_ALERTS_REQUEST: 'emergency/FETCH_ALERTS_REQUEST',
  FETCH_ALERTS_SUCCESS: 'emergency/FETCH_ALERTS_SUCCESS',
  FETCH_ALERTS_FAILURE: 'emergency/FETCH_ALERTS_FAILURE',
  CREATE_ALERT_REQUEST: 'emergency/CREATE_ALERT_REQUEST',
  CREATE_ALERT_SUCCESS: 'emergency/CREATE_ALERT_SUCCESS',
  CREATE_ALERT_FAILURE: 'emergency/CREATE_ALERT_FAILURE',
} as const;

export interface FetchAlertsRequestAction {
  type: typeof EMERGENCY_ACTIONS.FETCH_ALERTS_REQUEST;
}

export interface FetchAlertsSuccessAction {
  type: typeof EMERGENCY_ACTIONS.FETCH_ALERTS_SUCCESS;
  payload: EmergencyAlert[];
}

export interface FetchAlertsFailureAction {
  type: typeof EMERGENCY_ACTIONS.FETCH_ALERTS_FAILURE;
  error: string;
}

export interface CreateAlertRequestAction {
  type: typeof EMERGENCY_ACTIONS.CREATE_ALERT_REQUEST;
  payload: CreateAlertPayload;
}

export interface CreateAlertSuccessAction {
  type: typeof EMERGENCY_ACTIONS.CREATE_ALERT_SUCCESS;
  payload: EmergencyAlert;
}

export interface CreateAlertFailureAction {
  type: typeof EMERGENCY_ACTIONS.CREATE_ALERT_FAILURE;
  error: string;
}

export type EmergencyAction =
  | FetchAlertsRequestAction
  | FetchAlertsSuccessAction
  | FetchAlertsFailureAction
  | CreateAlertRequestAction
  | CreateAlertSuccessAction
  | CreateAlertFailureAction;

export const fetchAlertsRequest = (): FetchAlertsRequestAction => ({
  type: EMERGENCY_ACTIONS.FETCH_ALERTS_REQUEST,
});

export const createAlertRequest = (payload: CreateAlertPayload): CreateAlertRequestAction => ({
  type: EMERGENCY_ACTIONS.CREATE_ALERT_REQUEST,
  payload,
});

export function emergencyReducer(
  state: EmergencyState = initialEmergencyState,
  action: EmergencyAction
): EmergencyState {
  switch (action.type) {
    case EMERGENCY_ACTIONS.FETCH_ALERTS_REQUEST:
      return { ...state, loading: true, error: null };
    case EMERGENCY_ACTIONS.FETCH_ALERTS_SUCCESS:
      return { ...state, loading: false, alerts: action.payload };
    case EMERGENCY_ACTIONS.FETCH_ALERTS_FAILURE:
      return { ...state, loading: false, error: action.error };
    case EMERGENCY_ACTIONS.CREATE_ALERT_REQUEST:
      return { ...state, submitting: true, error: null };
    case EMERGENCY_ACTIONS.CREATE_ALERT_SUCCESS:
      return {
        ...state,
        submitting: false,
        alerts: [action.payload, ...state.alerts],
      };
    case EMERGENCY_ACTIONS.CREATE_ALERT_FAILURE:
      return { ...state, submitting: false, error: action.error };
    default:
      return state;
  }
}