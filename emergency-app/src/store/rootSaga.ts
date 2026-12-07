// src/store/rootSaga.ts
import { all, fork } from 'redux-saga/effects';
import { emergencySaga } from './emergency/emergencySaga';

export function* rootSaga() {
  yield all([fork(emergencySaga)]);
}