
import { combineReducers } from "redux";

import emergencyReducer from "./emergency/emergencyReducer";

const rootReducer = combineReducers({
  emergency: emergencyReducer,
});

export default rootReducer;
