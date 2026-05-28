import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';

export interface AppSettings {
  id?: string;
  logo_url: string;
  background_image_url: string;
  app_name: string;
  primary_color: string;
  updated_at?: string;
}

const defaultSettings: AppSettings = {
  logo_url: '/logo.svg',
  background_image_url: '/auth-bg.jpg',
  app_name: 'Church Portal',
  primary_color: '#3b82f6',
};

export function useAppSettings() {
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('app_settings')
        .select('*')
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching settings:', error);
        setSettings(defaultSettings);
        return;
      }

      if (data) {
        setSettings(data);
      } else {
        setSettings(defaultSettings);
      }
    } catch (err) {
      console.error('Error:', err);
      setSettings(defaultSettings);
    } finally {
      setLoading(false);
    }
  };

  return { settings, loading, refetch: fetchSettings };
}