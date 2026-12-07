import { Accelerometer } from 'expo-sensors';
import {
  calculateAccelerationMagnitude,
  isSignificantMotion,
  SensorReading,
} from '../utils/emergencyHelpers';

export async function checkAccelerometerAvailable(): Promise<boolean> {
  try {
    return await Accelerometer.isAvailableAsync();
  } catch {
    return false;
  }
}

export function subscribeToAccelerometer(
  onReading: (reading: SensorReading) => void,
  intervalMs = 400
): () => void {
  Accelerometer.setUpdateInterval(intervalMs);

  const subscription = Accelerometer.addListener(({ x, y, z }) => {
    const magnitude = calculateAccelerationMagnitude(x, y, z);
    const motionAlert = isSignificantMotion(magnitude);
    onReading({ x, y, z, magnitude, motionAlert });
  });

  return () => {
    subscription.remove();
  };
}