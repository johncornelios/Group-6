import { combineReducers } from "@reduxjs/toolkit";
import evidenceReducer from "./evidenceSlice";

const rootReducer = combineReducers({
  evidence: evidenceReducer,
});

export type RootState = ReturnType<typeof rootReducer>;
export default rootReducer;