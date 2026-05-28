/*
================================================================================
COMPLETE DEMO SETUP SCRIPT FOR SUPABASE
================================================================================

This script sets up everything needed for the Church CMS demo:
1. Populates app_settings table (fixes 406 errors)
2. Creates demo auth users with proper passwords
3. Creates member records and links them to auth users
4. Assigns roles and organizational structure
5. Creates sample data (events, meetings, etc.)

INSTRUCTIONS:
1. Go to your Supabase dashboard: https://supabase.com/dashboard/project/spblchjceiuryqmgxrun
2. Navigate to SQL Editor
3. Copy and paste this entire script
4. Click "Run" to execute

DEMO USER CREDENTIALS:
- admin@churchcms.demo / admin123!
- coordinator@churchcms.demo / coord123!
- regional@churchcms.demo / region123!
- groupleader@churchcms.demo / leader123!
- grouphost@churchcms.demo / host123!
- member@churchcms.demo / member123!
- zonal@churchcms.demo / zonal123!
- deputy@churchcms.demo / deputy123!
- pending@churchcms.demo / pending123!

================================================================================
*/

-- ============================================================================
-- STEP 1: FIX APP SETTINGS TABLE (Fixes 406 errors)
-- ============================================================================

-- Temporarily disable RLS to insert default data
ALTER TABLE app_settings DISABLE ROW LEVEL SECURITY;

-- Insert default settings if none exist
INSERT INTO app_settings (logo_url, background_image_url, app_name, primary_color)
SELECT '/logo.png', '/auth-bg.jpg', 'Church Portal', '#3b82f6'
WHERE NOT EXISTS (SELECT 1 FROM app_settings);

-- Re-enable RLS
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

-- Verify app_settings data
SELECT 'App Settings Created:' as status, * FROM app_settings;

-- ============================================================================
-- STEP 2: CREATE DEMO AUTH USERS
-- ============================================================================

-- Create demo auth users with proper passwords
-- Note: These will be created in the auth.users table
BEGIN:

-- Create demo users (AUTH)
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at)
VALUES
  ('21111111-1111-1111-1111-111111111111',
   'coordinator@demo.com',
   crypt('Admin123!', gen_salt('bf')),
   now()
  )
  ON CONFLICT DO NOTHING;

-- Members table
INSERT INTO "public"."members" ("user_id", "first_name", "middle_name", "last_name", "gender", "date_of_birth", "email_address", "mobile_phone", "group_id", "status", "is_active", "email_verified", "consent_to_data", "user_photo", "created_at", "updated_at", "Area_of_Residence", "Nearest_Landmark", "meeting_day", "country_code", "Country") VALUES ('21111111-1111-1111-1111-111111111111', 'Admin', null, 'Demo', 'MALE', null, 'coordinator@demo.com', '+254770238423', null, 'APPROVED', 'true', 'true', 'true', null, '2026-01-10 05:54:57+00', '2026-01-10 05:54:58+00', 'KANGEMI', null, 'WEDNESDAY', 'KE', null)
ON CONFLICT DO NOTHING;  

-- Create profiles
INSERT INTO public.member_roles (user_id, role_id, assigned_at,revoked_at)
VALUES
  ('21111111-1111-1111-1111-111111111111', '1', '2026-01-10 05:54:57+00', null)
  ON CONFLICT DO NOTHING;

COMMIT;