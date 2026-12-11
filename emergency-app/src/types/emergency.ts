
export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relationship?: string;
}

export interface EmergencyData {
  contacts?: EmergencyContact[];
  status?: string;
  location?: {
    latitude?: number;
    longitude?: number;
    address?: string;
  } | null;
  notes?: string;
}

export interface EmergencyReport {
  id: string;
  user_name: string;
  status: string;
  location: {
    latitude?: number;
    longitude?: number;
    address?: string;
  } | null;
  notes: string | null;
  contacts: EmergencyContact[];
  created_at: string;
}

export interface CreateEmergencyReport {
  user_name: string;
  status?: string;
  location?: {
    latitude?: number;
    longitude?: number;
    address?: string;
  } | null;
  notes?: string;
  contacts?: EmergencyContact[];
}
