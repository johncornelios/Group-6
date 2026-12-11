
import { all, fork } from "redux-saga/effects";

import emergencySaga from "./emergency/emergencySaga";

export default function* rootSaga() {
  yield all([
    fork(emergencySaga),
  ]);
}
