import { EmergencyAlert } from '../types/emergency';

export const ALERT_ACTIONS = {
  FETCH_REQUEST: 'alerts/FETCH_REQUEST',
  FETCH_SUCCESS: 'alerts/FETCH_SUCCESS',
  FETCH_FAILURE: 'alerts/FETCH_FAILURE',

  CREATE_REQUEST: 'alerts/CREATE_REQUEST',
  CREATE_SUCCESS: 'alerts/CREATE_SUCCESS',
  CREATE_FAILURE: 'alerts/CREATE_FAILURE',

  UPDATE_REQUEST: 'alerts/UPDATE_REQUEST',
  UPDATE_SUCCESS: 'alerts/UPDATE_SUCCESS',
  UPDATE_FAILURE: 'alerts/UPDATE_FAILURE',

  DELETE_REQUEST: 'alerts/DELETE_REQUEST',
  DELETE_SUCCESS: 'alerts/DELETE_SUCCESS',
  DELETE_FAILURE: 'alerts/DELETE_FAILURE',
} as const;

export type AlertState = {
  alerts: EmergencyAlert[];
  loading: boolean;
  error: string | null;
  fromCache: boolean;
};

const initialState: AlertState = {
  alerts: [],
  loading: false,
  error: null,
  fromCache: false,
};

export function alertReducer(state: AlertState = initialState, action: any): AlertState {
  switch (action.type) {
    case ALERT_ACTIONS.FETCH_REQUEST:
    case ALERT_ACTIONS.CREATE_REQUEST:
    case ALERT_ACTIONS.UPDATE_REQUEST:
    case ALERT_ACTIONS.DELETE_REQUEST:
      return { ...state, loading: true, error: null };

    case ALERT_ACTIONS.FETCH_SUCCESS:
      return {
        ...state,
        loading: false,
        alerts: action.payload.alerts,
        fromCache: action.payload.fromCache,
        error: null,
      };

    case ALERT_ACTIONS.CREATE_SUCCESS:
      return {
        ...state,
        loading: false,
        alerts: [action.payload, ...state.alerts],
        fromCache: false,
        error: null,
      };

    case ALERT_ACTIONS.UPDATE_SUCCESS:
      return {
        ...state,
        loading: false,
        alerts: state.alerts.map((item) =>
          item.id === action.payload.id ? action.payload : item
        ),
        error: null,
      };

    case ALERT_ACTIONS.DELETE_SUCCESS:
      return {
        ...state,
        loading: false,
        alerts: state.alerts.filter((item) => item.id !== action.payload),
        error: null,
      };

    case ALERT_ACTIONS.FETCH_FAILURE:
    case ALERT_ACTIONS.CREATE_FAILURE:
    case ALERT_ACTIONS.UPDATE_FAILURE:
    case ALERT_ACTIONS.DELETE_FAILURE:
      return {
        ...state,
        loading: false,
        error: action.payload,
      };

    default:
      return state;
  }
}