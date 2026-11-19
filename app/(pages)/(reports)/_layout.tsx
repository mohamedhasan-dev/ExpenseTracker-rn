import { Stack } from "expo-router";

export const unstable_settings = {
  initialRouteName: "Reports",
};

export default function Layout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="Reports" />
      <Stack.Screen name="CategoryAnalytics" />
    </Stack>
  );
}

