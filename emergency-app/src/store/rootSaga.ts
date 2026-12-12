import { all, fork } from "redux-saga/effects";
import emergencySaga from "./emergencySaga";

export default function* rootSaga() {
  yield all([fork(emergencySaga)]);
}