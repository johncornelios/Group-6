import { all, fork } from "redux-saga/effects";
import evidenceSaga from "./evidenceSaga";

export default function* rootSaga() {
  yield all([fork(evidenceSaga)]);
}
