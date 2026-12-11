
import type { NewEmergencyReport } from
  "../../services/emergencyReportService";

export const FETCH_REPORTS = "FETCH_REPORTS";
export const FETCH_REPORTS_SUCCESS = "FETCH_REPORTS_SUCCESS";
export const FETCH_REPORTS_FAILURE = "FETCH_REPORTS_FAILURE";

export const CREATE_REPORT = "CREATE_REPORT";
export const CREATE_REPORT_SUCCESS = "CREATE_REPORT_SUCCESS";
export const CREATE_REPORT_FAILURE = "CREATE_REPORT_FAILURE";

export const UPDATE_REPORT_STATUS = "UPDATE_REPORT_STATUS";

export const DELETE_REPORT = "DELETE_REPORT";

export const fetchReports = () => ({
  type: FETCH_REPORTS,
});

export const createReport = (
  report: NewEmergencyReport
) => ({
  type: CREATE_REPORT,
  payload: report,
});
