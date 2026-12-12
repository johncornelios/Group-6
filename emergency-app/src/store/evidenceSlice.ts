export type EvidenceUploadPayload = { id: string; uri: string; capturedAt: string | null };
type CloudEvidence = EvidenceUploadPayload;
type EvidenceState = {
  cloudRecords: CloudEvidence[];
  loading: boolean;
  syncing: boolean;
  error: string | null;
  lastSync: string | null;
};
type PayloadAction<P> = { type: string; payload: P };

const createSlice = ({
  name,
  initialState,
  reducers,
}: {
  name: string;
  initialState: EvidenceState;
  reducers: Record<string, (state: EvidenceState, action: PayloadAction<any>) => void>;
}) => {
  const actions = Object.fromEntries(
    Object.keys(reducers).map((key) => [
      key,
      (payload?: unknown) => ({ type: `${name}/${key}`, payload }),
    ]),
  ) as Record<string, (payload?: unknown) => PayloadAction<unknown>>;

  const reducer = (state = initialState, action: PayloadAction<unknown>): EvidenceState => {
    const prefix = `${name}/`;
    if (!action.type.startsWith(prefix)) return state;

    const caseReducer = reducers[action.type.slice(prefix.length)];
    if (!caseReducer) return state;

    const nextState = { ...state };
    caseReducer(nextState, action);
    return nextState;
  };

  return { actions, reducer };
};

const initialState: EvidenceState = {
  cloudRecords: [], loading: false, syncing: false, error: null, lastSync: null,
};

const evidenceSlice = createSlice({
  name: "evidence",
  initialState,
  reducers: {
    loadCloudEvidenceRequested(state: EvidenceState) { state.loading = true; state.error = null; },
    loadCloudEvidenceSucceeded(state: EvidenceState, action: PayloadAction<CloudEvidence[]>) {
      state.loading = false; state.cloudRecords = action.payload; state.lastSync = new Date().toISOString();
    },
    uploadEvidenceRequested(state: EvidenceState, _action: PayloadAction<EvidenceUploadPayload>) { state.syncing = true; state.error = null; },
    uploadEvidenceSucceeded(state: EvidenceState) { state.syncing = false; state.lastSync = new Date().toISOString(); },
    deleteCloudEvidenceRequested(state: EvidenceState, _action: PayloadAction<string>) { state.loading = true; state.error = null; },
    deleteCloudEvidenceSucceeded(state: EvidenceState, action: PayloadAction<string>) {
      state.loading = false; state.cloudRecords = state.cloudRecords.filter((item) => item.id !== action.payload);
    },
    evidenceOperationFailed(state: EvidenceState, action: PayloadAction<string>) {
      state.loading = false; state.syncing = false; state.error = action.payload;
    },
  },
});

export const {
  loadCloudEvidenceRequested, loadCloudEvidenceSucceeded,
  uploadEvidenceRequested, uploadEvidenceSucceeded,
  deleteCloudEvidenceRequested, deleteCloudEvidenceSucceeded,
  evidenceOperationFailed,
} = evidenceSlice.actions;
export default evidenceSlice.reducer;
