import type { NewEmergencyReport } from "../services/emergencyReportService";

export const FETCH_REPORTS_REQUEST = "emergency/FETCH_REPORTS_REQUEST";
export const FETCH_REPORTS_SUCCESS = "emergency/FETCH_REPORTS_SUCCESS";
export const CREATE_REPORT_REQUEST = "emergency/CREATE_REPORT_REQUEST";
export const CREATE_REPORT_SUCCESS = "emergency/CREATE_REPORT_SUCCESS";
export const UPDATE_STATUS_REQUEST = "emergency/UPDATE_STATUS_REQUEST";
export const UPDATE_STATUS_SUCCESS = "emergency/UPDATE_STATUS_SUCCESS";
export const DELETE_REPORT_REQUEST = "emergency/DELETE_REPORT_REQUEST";
export const DELETE_REPORT_SUCCESS = "emergency/DELETE_REPORT_SUCCESS";
export const REPORT_FAILURE = "emergency/REPORT_FAILURE";
export const REPORT_QUEUED = "emergency/REPORT_QUEUED";
export const SYNC_QUEUE_REQUEST = "emergency/SYNC_QUEUE_REQUEST";
export const SYNC_QUEUE_SUCCESS = "emergency/SYNC_QUEUE_SUCCESS";

export const fetchReports = () => ({ type: FETCH_REPORTS_REQUEST });
export const createReport = (payload: NewEmergencyReport) => ({
  type: CREATE_REPORT_REQUEST,
  payload,
});
export const updateStatus = (id: string, status: string) => ({
  type: UPDATE_STATUS_REQUEST,
  payload: { id, status },
});
export const deleteReport = (id: string) => ({
  type: DELETE_REPORT_REQUEST,
  payload: id,
});
export const syncQueue = () => ({ type: SYNC_QUEUE_REQUEST });