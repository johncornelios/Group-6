// src/store/rootReducer.ts
import { combineReducers } from '@reduxjs/toolkit';
import emergencyReducer from './emergency/emergencySlice';

export const rootReducer = combineReducers({
  emergency: emergencyReducer,
});

export type RootState = ReturnType<typeof rootReducer>;