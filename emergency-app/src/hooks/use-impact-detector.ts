import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import { Accelerometer } from "expo-sensors";

// Triggers when total acceleration passes the threshold (in g units).
// Does nothing on web, because the accelerometer only works on a real phone.
export function useImpactDetector(
  enabled: boolean,
  onImpact: () => void,
  threshold = 2.5
) {
  const callbackRef = useRef(onImpact);
  callbackRef.current = onImpact;

  useEffect(() => {
    if (!enabled || Platform.OS === "web") return;

    let subscription: { remove: () => void } | null = null;
    let lastTrigger = 0;
    let cancelled = false;

    (async () => {
      try {
        const available = await Accelerometer.isAvailableAsync();
        if (!available || cancelled) return;

        Accelerometer.setUpdateInterval(200);
        subscription = Accelerometer.addListener(({ x, y, z }) => {
          const g = Math.sqrt(x * x + y * y + z * z);
          const now = Date.now();
          if (g > threshold && now - lastTrigger > 10000) {
            lastTrigger = now;
            callbackRef.current();
          }
        });
      } catch {
        // sensor not supported on this device, so ignore it
      }
    })();

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [enabled, threshold]);
}