export type AlertStatus = 'ACTIVE' | 'RESOLVED';

export type EmergencyAlert = {
  id: number;
  created_at?: string;
  alert_type: string;
  location: string;
  status: AlertStatus | string;
  photo_uri?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

export type SavedEmergencyProfile = {
  fullName: string;
  bloodType: string;
  medicalNotes: string;
  contactName: string;
  contactPhone: string;
};

export type SensorReading = {
  x: number;
  y: number;
  z: number;
  motionAlert: boolean;
};