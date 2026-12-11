import { combineReducers } from "@reduxjs/toolkit";
import evidenceReducer from "./evidenceSlice";
import emergencyReducer from "../redux/emergency/emergencyReducer";

const rootReducer = combineReducers({
  evidence: evidenceReducer,
  emergency: emergencyReducer,
});

export type RootState = ReturnType<typeof rootReducer>;
export default rootReducer;
