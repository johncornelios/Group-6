export default {
  expo: {
    name: 'Community Emergency Response',
    slug: 'community-emergency-response',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/images/icon.png',
    scheme: 'emergencyapp',
    userInterfaceStyle: 'automatic',
    plugins: [
      'expo-router',
      'expo-secure-store',
      'expo-status-bar',
    ],
    android: {
      package: 'com.group6.emergencyapp',
      adaptiveIcon: {
        foregroundImage: './assets/images/android-icon-foreground.png',
        backgroundColor: '#ffffff',
      },
    },
    extra: {
      router: {},
      eas: {
        projectId: '25e03e8b-718e-4e95-9666-4e981c690f2d',
      },
      supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
      supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    },
  },
};