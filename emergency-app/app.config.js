export default ({ config }) => ({
  ...config,
  expo: {
    ...config.expo,
    name: 'Community Emergency Response',
    slug: 'community-emergency-response',
    version: '1.0.0',
    orientation: 'portrait',
    android: {
      ...config.expo?.android,
      package: 'com.group6.emergencyresponse',
      versionCode: 1,
      permissions: [
        'ACCESS_COARSE_LOCATION',
        'ACCESS_FINE_LOCATION',
        'CAMERA',
      ],
    },
    plugins: [
      'expo-secure-store',
      [
        'expo-location',
        {
          locationAlwaysAndWhenInUsePermission:
            'Allow Community Emergency Response to access your location during emergencies.',
        },
      ],
      [
        'expo-camera',
        {
          cameraPermission:
            'Allow Community Emergency Response to capture emergency photo evidence.',
        },
      ],
    ],
    extra: {
      ...config.expo?.extra,
      eas: {
        ...config.expo?.extra?.eas,
        projectId: '25e03e8b-718e-4e95-9666-4e981c690f2d',
      },
      supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
      supabaseKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    },
  },
});