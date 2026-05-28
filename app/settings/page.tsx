"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Button } from "@/components/ui/button";
import { LoginPreview } from "@/components/LoginPreview";

interface AppSettings {
  id?: string;
  logo_url: string;
  background_image_url: string;
  app_name: string;
  primary_color: string;
  updated_at?: string;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>({
    logo_url: "/logo.png",
    background_image_url: "/auth-bg.jpg",
    app_name: "Church Portal",
    primary_color: "#3b82f6",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from("app_settings")
        .select("*")
        .single();

      if (error && error.code !== "PGRST116") {
        console.error("Error fetching settings:", error);
        return;
      }

      if (data) {
        setSettings(data);
      }
    } catch (err) {
      console.error("Error:", err);
    }
  };

  const saveSettings = async () => {
    setLoading(true);
    setMessage("");

    try {
      const { data, error } = await supabase
        .from("app_settings")
        .upsert(settings)
        .select()
        .single();

      if (error) throw error;

      setSettings(data);
      setMessage("Settings saved successfully!");
    } catch (err: any) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (file: File, type: 'logo' | 'background') => {
    if (!file) return;

    const fileExt = file.name.split('.').pop();
    const fileName = `${type}-${Date.now()}.${fileExt}`;
    const filePath = `public/${fileName}`;

    try {
      const { error: uploadError } = await supabase.storage
        .from('assets')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from('assets')
        .getPublicUrl(filePath);

      if (type === 'logo') {
        setSettings(prev => ({ ...prev, logo_url: data.publicUrl }));
      } else {
        setSettings(prev => ({ ...prev, background_image_url: data.publicUrl }));
      }
    } catch (err: any) {
      setMessage(`Upload error: ${err.message}`);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-8">App Settings</h1>

      <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            App Name
          </label>
          <input
            type="text"
            className="input"
            value={settings.app_name}
            onChange={(e) => setSettings(prev => ({ ...prev, app_name: e.target.value }))}
            placeholder="Church Portal"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Primary Color
          </label>
          <div className="flex items-center space-x-3">
            <input
              type="color"
              value={settings.primary_color}
              onChange={(e) => setSettings(prev => ({ ...prev, primary_color: e.target.value }))}
              className="w-12 h-10 rounded border border-gray-300"
            />
            <input
              type="text"
              className="input flex-1"
              value={settings.primary_color}
              onChange={(e) => setSettings(prev => ({ ...prev, primary_color: e.target.value }))}
              placeholder="#3b82f6"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Logo URL
          </label>
          <div className="space-y-3">
            <input
              type="text"
              className="input"
              value={settings.logo_url}
              onChange={(e) => setSettings(prev => ({ ...prev, logo_url: e.target.value }))}
              placeholder="/logo.png"
            />
            <div>
              <label className="block text-sm text-gray-500 mb-1">Or upload new logo:</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file, 'logo');
                }}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
            </div>
            {settings.logo_url && (
              <div className="mt-2">
                <img src={settings.logo_url} alt="Logo preview" className="h-16 object-contain" />
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Background Image URL
          </label>
          <div className="space-y-3">
            <input
              type="text"
              className="input"
              value={settings.background_image_url}
              onChange={(e) => setSettings(prev => ({ ...prev, background_image_url: e.target.value }))}
              placeholder="/auth-bg.jpg"
            />
            <div>
              <label className="block text-sm text-gray-500 mb-1">Or upload new background:</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file, 'background');
                }}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
            </div>
            {settings.background_image_url && (
              <div className="mt-2">
                <img src={settings.background_image_url} alt="Background preview" className="h-32 w-full object-cover rounded" />
              </div>
            )}
          </div>
        </div>

        {message && (
          <div className={`p-3 rounded ${message.includes('Error') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
            {message}
          </div>
        )}

        <Button
          onClick={saveSettings}
          disabled={loading}
          className="w-full"
        >
          {loading ? "Saving..." : "Save Settings"}
        </Button>
      </div>

      <div className="mt-8 bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4">Preview</h2>
        <LoginPreview settings={settings} />
      </div>
    </div>
  );
}