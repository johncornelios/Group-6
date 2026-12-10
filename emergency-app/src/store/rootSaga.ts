
import { all, fork } from "redux-saga/effects";
import incidentsSaga from "./incidentsSaga";

export default function* rootSaga() {
  yield all([
    fork(incidentsSaga),
  ]);
}
