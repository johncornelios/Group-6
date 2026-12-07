export interface SensorReading {
  x: number;
  y: number;
  z: number;
  magnitude: number;
  motionAlert: boolean;
}

export interface LocationData {
  latitude: number | null;
  longitude: number | null;
  label: string;
  isFallback: boolean;
}

export interface EmergencyAlertRecord {
  id: string;
  userName: string;
  status: 'SAFE' | 'STANDBY' | 'EMERGENCY';
  location: LocationData;
  sensor: SensorReading;
  evidenceUri: string | null;
  createdAt: string;
  synced: boolean;
}

export function calculateAccelerationMagnitude(
  x: number,
  y: number,
  z: number
): number {
  const mag = Math.sqrt(x * x + y * y + z * z);
  return Number(mag.toFixed(2));
}

export function isSignificantMotion(
  magnitude: number,
  threshold = 2.2
): boolean {
  return magnitude >= threshold;
}

export function formatCoordinates(
  lat: number | null,
  lng: number | null
): string {
  if (lat === null || lng === null) return 'Coordinates unavailable';
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}