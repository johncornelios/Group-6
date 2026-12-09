import React from 'react';
import { Provider } from 'react-redux';
import { Stack } from 'expo-router';
import { store } from '../store';

export default function RootLayout() {
  return (
    <Provider store={store}>
      <Stack screenOptions={{ headerTitle: 'Community Emergency Response' }} />
    </Provider>
  );
}