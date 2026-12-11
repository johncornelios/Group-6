# Community Response – Final PIT Flowchart

```mermaid
flowchart TD
    A([Open Community Response App]) --> B[Root Layout loads Redux Provider]
    B --> C[Redux Store initializes Reducer and Saga]
    C --> D[User opens Camera screen]
    D --> E[useState manages camera, photo, and saving UI]
    E --> F[useEffect manages camera lifecycle and cleanup]
    F --> G[Capture photo]
    G --> H[Service saves evidence locally]
    H --> I[Dispatch uploadEvidenceRequested]
    I --> J[Redux Reducer updates syncing state]
    J --> K[Redux Saga handles asynchronous upload]
    K --> L[Supabase Service ensures anonymous session]
    L --> M[Upload image to private Storage bucket]
    M --> N[Insert metadata into incidents table]
    N --> O{Operation successful?}
    O -- Yes --> P[Reducer updates success state]
    P --> Q[Records screen requests cloud records]
    Q --> R[Service reads database and signed image URLs]
    R --> S[Reducer stores cloud records]
    O -- No --> T[Reducer stores error message]
    T --> U[Records screen displays sync error]
    S --> V([User can review saved local evidence])
```

## Concepts demonstrated
- **Reducer:** stores cloud evidence, loading state, syncing state, and errors.
- **Saga:** coordinates upload, fetch, and delete asynchronous operations.
- **Service:** contains Supabase authentication, Storage, and database calls.
- **useState:** controls component-level camera and screen UI state.
- **useEffect:** handles camera setup/cleanup and other component side effects.
