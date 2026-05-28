-- Create app_settings table for customizable app configuration
CREATE TABLE IF NOT EXISTS app_settings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    logo_url TEXT DEFAULT '/logo.svg',
    background_image_url TEXT DEFAULT '/auth-bg.jpg',
    app_name TEXT DEFAULT 'Church Portal',
    primary_color TEXT DEFAULT '#3b82f6',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create a trigger to update the updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_app_settings_updated_at 
    BEFORE UPDATE ON app_settings 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Insert default settings if none exist
INSERT INTO app_settings (logo_url, background_image_url, app_name, primary_color)
SELECT '/logo.svg', '/auth-bg.jpg', 'Church Portal', '#3b82f6'
WHERE NOT EXISTS (SELECT 1 FROM app_settings);

-- Enable RLS (Row Level Security)
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

-- Create policies for app_settings
-- Allow all authenticated users to read settings
CREATE POLICY "Allow authenticated users to read app settings" ON app_settings
    FOR SELECT USING (auth.role() = 'authenticated');

-- Allow only admins to update settings (you may need to adjust this based on your role system)
CREATE POLICY "Allow admins to update app settings" ON app_settings
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM member_roles mr
            JOIN roles r ON mr.role_id = r.role_id
            WHERE mr.user_id = auth.uid()
            AND r.role_name = 'ADMIN'
            AND mr.revoked_at IS NULL
        )
    );

-- Create storage bucket for assets if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('assets', 'assets', true)
ON CONFLICT (id) DO NOTHING;

-- Create storage policies for assets bucket
CREATE POLICY "Allow authenticated users to upload assets" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'assets' 
        AND auth.role() = 'authenticated'
    );

CREATE POLICY "Allow public access to assets" ON storage.objects
    FOR SELECT USING (bucket_id = 'assets');