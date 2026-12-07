import { configureStore } from '@reduxjs/toolkit';
import createSagaMiddleware from 'redux-saga';
import { emergencyReducer } from './emergencySlice';
import { emergencySaga } from './emergencySaga';

const sagaMiddleware = createSagaMiddleware();

export const store = configureStore({
  reducer: {
    alertsState: emergencyReducer as unknown as (
      state: any,
      action: any
    ) => any,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({ thunk: false }).concat(sagaMiddleware),
});

sagaMiddleware.run(emergencySaga);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;