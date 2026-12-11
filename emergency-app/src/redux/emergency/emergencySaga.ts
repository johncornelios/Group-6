
import {
  call,
  put,
  takeLatest,
} from "redux-saga/effects";

import {
  FETCH_REPORTS,
  FETCH_REPORTS_SUCCESS,
  FETCH_REPORTS_FAILURE,
  CREATE_REPORT,
  CREATE_REPORT_SUCCESS,
  CREATE_REPORT_FAILURE,
} from "./emergencyActions";

import {
  getEmergencyReports,
  createEmergencyReport,
} from "../../services/emergencyReportService";

function* fetchReportsSaga(): Generator<any, void, any> {
  try {
    const reports = yield call(getEmergencyReports);

    yield put({
      type: FETCH_REPORTS_SUCCESS,
      payload: reports,
    });
  } catch (error: any) {
    yield put({
      type: FETCH_REPORTS_FAILURE,
      payload: error.message ?? "Failed to load reports",
    });
  }
}

function* createReportSaga(
  action: any
): Generator<any, void, any> {
  try {
    const report = yield call(
      createEmergencyReport,
      action.payload
    );

    yield put({
      type: CREATE_REPORT_SUCCESS,
      payload: report,
    });
  } catch (error: any) {
    yield put({
      type: CREATE_REPORT_FAILURE,
      payload: error.message ?? "Failed to create report",
    });
  }
}

export default function* emergencySaga() {
  yield takeLatest(FETCH_REPORTS, fetchReportsSaga);
  yield takeLatest(CREATE_REPORT, createReportSaga);
}
