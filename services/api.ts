import Constants from "expo-constants";
import { Platform } from "react-native";

// Base URL of the ExpenseTracker backend.
// Priority:
// 1. Explicit environment variable: EXPO_PUBLIC_API_URL (via app/.env)
// 2. Metro development host IP (when connecting from physical device)
// 3. Android emulator loopback alias (10.0.2.2:5001)
// 4. Localhost fallback (127.0.0.1:5001)
const getFallbackApiUrl = (): string => {
  // If running in development via Expo Go / Dev Client, hostUri has the host IP (e.g. "192.168.1.5:8081")
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const hostIp = hostUri.split(":")[0];
    if (hostIp) {
      return `http://${hostIp}:5001`;
    }
  }

  // Android emulator connects to host machine via 10.0.2.2
  if (Platform.OS === "android") {
    return "http://10.0.2.2:5001";
  }

  // iOS simulator or Web
  return "http://localhost:5001";
};

export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ?? getFallbackApiUrl();
