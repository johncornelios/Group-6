
import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "react-native";
import { Provider } from "react-redux";

import store from "../redux/store";

export default function RootLayout() {
  return (
    <Provider store={store}>
      <>
        <StatusBar
          barStyle="dark-content"
          backgroundColor="#F8FAFC"
        />

        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: {
              backgroundColor: "#F8FAFC",
            },
          }}
        >
          <Stack.Screen
            name="index"
            options={{ headerShown: false }}
          />

          <Stack.Screen
            name="(tabs)"
            options={{ headerShown: false }}
          />
        </Stack>
      </>
    </Provider>
  );
}
