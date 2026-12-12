import { combineReducers } from "redux";
import evidenceReducer from "./evidenceSlice";
import emergencyReducer from "./emergencyReducer";

const rootReducer = combineReducers({
  evidence: evidenceReducer,
  emergency: emergencyReducer,
});

export type RootState = ReturnType<typeof rootReducer>;
export default rootReducer;