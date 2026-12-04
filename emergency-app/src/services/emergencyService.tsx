import { supabase } from '../lib/supabase';

export interface EmergencyAlert {
  id?: string | number;
  created_at?: string;
  alert_type: string;
  location: string;
  status?: string;
}

export const emergencyService = {
  fetchAlerts: async (): Promise<EmergencyAlert[]> => {
    const { data, error } = await supabase
      .from('emergency_alerts')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return data ?? [];
  },

  createAlert: async (alert: EmergencyAlert): Promise<EmergencyAlert> => {
    const payload = {
      alert_type: alert.alert_type,
      location: alert.location,
      status: alert.status ?? 'ACTIVE',
    };

    const { data, error } = await supabase
      .from('emergency_alerts')
      .insert([payload])
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  },
};