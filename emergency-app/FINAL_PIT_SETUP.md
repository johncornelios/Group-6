# Final PIT setup – Community Response

This update keeps the existing Expo Router application and adds a Redux Toolkit + Redux Saga + Supabase evidence workflow.

## 1. Install the new dependencies

From the `emergency-app` directory, run:

```bash
npm install
```

The package manifest now includes Redux Toolkit, React Redux, Redux Saga, and Supabase JS.

## 2. Configure Supabase credentials

1. Open the existing `community-response` project in Supabase.
2. Open Project Settings / API (or the API Keys page).
3. Copy the Project URL and the publishable key (or legacy anon key).
4. In the `emergency-app` root, create a file named `.env`.
5. Add:

```env
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
```

Do not put a `service_role` or secret key in the mobile app. The `.env` file is git-ignored.

## 3. Configure Supabase backend

1. In Supabase, open Authentication > Providers and enable Anonymous Sign-Ins.
2. Open SQL Editor.
3. Paste and run the contents of `supabase/setup.sql`.

This creates the `incidents` table, enables row-level security, and creates the private `incident-evidence` Storage bucket with per-user policies.

## 4. Run the app

```bash
npx expo start -c
```

Capture a photo on the Camera screen. The app first saves the photo locally (existing behavior), then Redux Saga uploads it to Supabase Storage and inserts its metadata into `public.incidents`. Open Records to see the cloud sync status and number of cloud records.

## 5. Android build

After the app has been tested on an Android device, create an installable build using EAS Build:

```bash
npx eas-cli build:configure
npx eas-cli build --platform android --profile preview
```

Follow the EAS prompts and install the generated APK on the test device.

## Important testing notes

- The Supabase cloud workflow requires valid `.env` values and the SQL setup above.
- The app continues to save captured photos locally even if cloud upload fails; the Records screen displays the cloud error.
- The current cloud workflow syncs newly captured evidence. Existing local evidence is not automatically uploaded.
- The current app uses anonymous Supabase sessions. For a production deployment, consider adding user accounts and account recovery.
- Confirm the app on a physical Android device, including camera permission, upload, listing, and delete behavior, before submission.
