-- Fix user registration to properly create member records

-- Create function to handle new user registration
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    -- Insert new member record
    INSERT INTO public.members (
        user_id, 
        first_name, 
        last_name, 
        email_address, 
        is_active, 
        status,
        email_verified
    )
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'first_name', 'Unknown'),
        COALESCE(NEW.raw_user_meta_data->>'last_name', 'User'),
        NEW.email,
        false,  -- Not active until approved
        'PENDING',  -- Pending approval
        NEW.email_confirmed_at IS NOT NULL
    );
    
    -- Assign default MEMBER role if roles exist
    INSERT INTO public.member_roles (user_id, role_id)
    SELECT NEW.id, role_id
    FROM public.roles
    WHERE role_name = 'MEMBER'
    ON CONFLICT DO NOTHING;  -- In case role doesn't exist yet
    
    RETURN NEW;
EXCEPTION
    WHEN OTHERS THEN
        -- Log the error but don't fail the user creation
        RAISE WARNING 'Failed to create member record for user %: %', NEW.id, SQLERRM;
        RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create trigger to automatically create member record when user signs up
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Insert default roles if they don't exist
INSERT INTO public.roles (role_name, description) VALUES
    ('ADMIN', 'Full system administrator access'),
    ('COORDINATOR', 'Regional coordinator with reporting access'),
    ('REGIONAL_LEADER', 'Regional leadership with reporting access'),
    ('GROUP_LEADER', 'Group leader with attendance management'),
    ('GROUP_HOST', 'Group host with attendance management'),
    ('MEMBER', 'Regular church member')
ON CONFLICT (role_name) DO NOTHING;

-- Create a function to manually fix existing users who don't have member records
CREATE OR REPLACE FUNCTION fix_existing_users()
RETURNS INTEGER AS $$
DECLARE
    user_record RECORD;
    fixed_count INTEGER := 0;
BEGIN
    -- Find auth users without member records
    FOR user_record IN 
        SELECT au.id, au.email, au.raw_user_meta_data, au.email_confirmed_at
        FROM auth.users au
        LEFT JOIN public.members m ON au.id = m.user_id
        WHERE m.user_id IS NULL
    LOOP
        -- Create member record for this user
        INSERT INTO public.members (
            user_id, 
            first_name, 
            last_name, 
            email_address, 
            is_active, 
            status,
            email_verified
        )
        VALUES (
            user_record.id,
            COALESCE(user_record.raw_user_meta_data->>'first_name', 'Unknown'),
            COALESCE(user_record.raw_user_meta_data->>'last_name', 'User'),
            user_record.email,
            false,
            'PENDING',
            user_record.email_confirmed_at IS NOT NULL
        );
        
        -- Assign default MEMBER role
        INSERT INTO public.member_roles (user_id, role_id)
        SELECT user_record.id, role_id
        FROM public.roles
        WHERE role_name = 'MEMBER'
        ON CONFLICT DO NOTHING;
        
        fixed_count := fixed_count + 1;
    END LOOP;
    
    RETURN fixed_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Run the fix function to handle any existing users
SELECT fix_existing_users() as users_fixed;

-- Update the log_audit function to work with the existing audit_logs table
CREATE OR REPLACE FUNCTION log_audit(
  p_user_id uuid,
  p_action text,
  p_entity text DEFAULT NULL,
  p_entity_id text DEFAULT NULL,
  p_ip_address inet DEFAULT NULL
) RETURNS void AS $$
BEGIN
  INSERT INTO public.audit_logs (user_id, action, entity, entity_id, ip_address)
  VALUES (p_user_id, p_action, p_entity, p_entity_id, p_ip_address);
EXCEPTION
    WHEN OTHERS THEN
        -- Log the error but don't fail the calling function
        RAISE WARNING 'Failed to log audit: %', SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;