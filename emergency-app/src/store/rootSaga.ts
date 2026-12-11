import { all, fork } from "redux-saga/effects";
import evidenceSaga from "./evidenceSaga";
import emergencySaga from "../redux/emergency/emergencySaga";

export default function* rootSaga() {
  yield all([
    fork(evidenceSaga),
    fork(emergencySaga),
  ]);
}
