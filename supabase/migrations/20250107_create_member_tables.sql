-- Create the core member management tables

-- 1. Create roles table
CREATE TABLE IF NOT EXISTS roles (
    role_id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    role_name TEXT UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default roles
INSERT INTO roles (role_name, description) VALUES
    ('ADMIN', 'Full system administrator access'),
    ('MEMBER', 'Regular church member'),
    ('COORDINATOR', 'Regional coordinator with reporting access'),
    ('REGIONAL_LEADER', 'Regional leadership with reporting access'),
    ('GROUP_LEADER', 'Group leader with attendance management'),
    ('GROUP_HOST', 'Group host with attendance management'),
    ('ZONAL_LEADER', 'Zonal leadership with zone management access'),
    ('DEPUTY_GROUP_LEADER', 'Deputy group leader with group assistance access')
ON CONFLICT (role_name) DO NOTHING;

-- 2. Create members table (matches existing schema)
CREATE TABLE IF NOT EXISTS members (
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    first_name TEXT NOT NULL,
    middle_name TEXT,
    last_name TEXT NOT NULL,
    gender TEXT,
    date_of_birth DATE,
    email_address TEXT UNIQUE,
    mobile_phone TEXT UNIQUE,
    group_id TEXT,
    status TEXT DEFAULT 'PENDING',
    is_active BOOLEAN DEFAULT true,
    email_verified BOOLEAN DEFAULT false,
    consent_to_data BOOLEAN DEFAULT false,
    user_photo JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Create member_roles table (many-to-many relationship)
CREATE TABLE IF NOT EXISTS member_roles (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role_id UUID REFERENCES roles(role_id) ON DELETE CASCADE NOT NULL,
    assigned_by UUID REFERENCES auth.users(id),
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    revoked_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, role_id)
);

-- 4. Create audit_logs table (if it doesn't exist)
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    entity TEXT,
    entity_id TEXT,
    details JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Create attendance_records table (if it doesn't exist)
CREATE TABLE IF NOT EXISTS attendance_records (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    meeting_id INTEGER NOT NULL,
    status TEXT DEFAULT 'PRESENT' CHECK (status IN ('PRESENT', 'ABSENT', 'EXCUSED')),
    notes TEXT,
    recorded_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, meeting_id)
);

-- 6. Create events table (if it doesn't exist)
CREATE TABLE IF NOT EXISTS events (
    event_id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    event_date TIMESTAMP WITH TIME ZONE NOT NULL,
    location TEXT,
    created_by UUID REFERENCES auth.users(id) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Create messages table (if it doesn't exist)
CREATE TABLE IF NOT EXISTS messages (
    message_id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    channel TEXT NOT NULL CHECK (channel IN ('EMAIL', 'SMS')),
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    sent_by UUID REFERENCES auth.users(id) NOT NULL,
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    delivery_status TEXT DEFAULT 'PENDING' CHECK (delivery_status IN ('PENDING', 'DELIVERED', 'FAILED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. Create polls table (if it doesn't exist)
CREATE TABLE IF NOT EXISTS polls (
    poll_id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    is_anonymous BOOLEAN DEFAULT false,
    created_by UUID REFERENCES auth.users(id) NOT NULL,
    start_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    end_date TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. Create weekly_meetings table (if it doesn't exist)
CREATE TABLE IF NOT EXISTS weekly_meetings (
    meeting_id SERIAL PRIMARY KEY,
    group_id TEXT NOT NULL,
    meeting_date DATE NOT NULL,
    recorded_by UUID REFERENCES auth.users(id) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(group_id, meeting_date)
);

-- Create triggers for updated_at columns
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers to tables that need them
CREATE TRIGGER update_roles_updated_at BEFORE UPDATE ON roles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_members_updated_at BEFORE UPDATE ON members FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_attendance_updated_at BEFORE UPDATE ON attendance_records FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_events_updated_at BEFORE UPDATE ON events FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_polls_updated_at BEFORE UPDATE ON polls FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security (RLS)
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE member_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_meetings ENABLE ROW LEVEL SECURITY;

-- Create RLS policies

-- Roles: Everyone can read, only admins can modify
CREATE POLICY "Allow all to read roles" ON roles FOR SELECT USING (true);
CREATE POLICY "Allow admins to manage roles" ON roles FOR ALL USING (
    EXISTS (
        SELECT 1 FROM member_roles mr
        JOIN roles r ON mr.role_id = r.role_id
        WHERE mr.user_id = auth.uid()
        AND r.role_name = 'ADMIN'
        AND mr.revoked_at IS NULL
    )
);

-- Members: Users can read their own data, admins can manage all
CREATE POLICY "Allow users to read own member data" ON members FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Allow admins to read all member data" ON members FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM member_roles mr
        JOIN roles r ON mr.role_id = r.role_id
        WHERE mr.user_id = auth.uid()
        AND r.role_name = 'ADMIN'
        AND mr.revoked_at IS NULL
    )
);
CREATE POLICY "Allow admins to manage members" ON members FOR ALL USING (
    EXISTS (
        SELECT 1 FROM member_roles mr
        JOIN roles r ON mr.role_id = r.role_id
        WHERE mr.user_id = auth.uid()
        AND r.role_name = 'ADMIN'
        AND mr.revoked_at IS NULL
    )
);

-- Member roles: Users can read their own roles, admins can manage all
CREATE POLICY "Allow users to read own roles" ON member_roles FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Allow admins to manage member roles" ON member_roles FOR ALL USING (
    EXISTS (
        SELECT 1 FROM member_roles mr
        JOIN roles r ON mr.role_id = r.role_id
        WHERE mr.user_id = auth.uid()
        AND r.role_name = 'ADMIN'
        AND mr.revoked_at IS NULL
    )
);

-- Audit logs: Only admins can read
CREATE POLICY "Allow admins to read audit logs" ON audit_logs FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM member_roles mr
        JOIN roles r ON mr.role_id = r.role_id
        WHERE mr.user_id = auth.uid()
        AND r.role_name = 'ADMIN'
        AND mr.revoked_at IS NULL
    )
);

-- Attendance: Users can read their own, leaders can manage their groups
CREATE POLICY "Allow users to read own attendance" ON attendance_records FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Allow leaders to manage attendance" ON attendance_records FOR ALL USING (
    EXISTS (
        SELECT 1 FROM member_roles mr
        JOIN roles r ON mr.role_id = r.role_id
        WHERE mr.user_id = auth.uid()
        AND r.role_name IN ('ADMIN', 'GROUP_LEADER', 'GROUP_HOST', 'DEPUTY_GROUP_LEADER')
        AND mr.revoked_at IS NULL
    )
);

-- Events: All authenticated users can read, leaders can manage
CREATE POLICY "Allow all to read events" ON events FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Allow leaders to manage events" ON events FOR ALL USING (
    EXISTS (
        SELECT 1 FROM member_roles mr
        JOIN roles r ON mr.role_id = r.role_id
        WHERE mr.user_id = auth.uid()
        AND r.role_name IN ('ADMIN', 'COORDINATOR', 'REGIONAL_LEADER', 'ZONAL_LEADER')
        AND mr.revoked_at IS NULL
    )
);

-- Messages: Users can read their own messages
CREATE POLICY "Allow users to read own messages" ON messages FOR SELECT USING (
    sent_by = auth.uid()
);
CREATE POLICY "Allow users to send messages" ON messages FOR INSERT WITH CHECK (sent_by = auth.uid());

-- Polls: All authenticated users can read, leaders can manage
CREATE POLICY "Allow all to read polls" ON polls FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Allow leaders to manage polls" ON polls FOR ALL USING (
    EXISTS (
        SELECT 1 FROM member_roles mr
        JOIN roles r ON mr.role_id = r.role_id
        WHERE mr.user_id = auth.uid()
        AND r.role_name IN ('ADMIN', 'COORDINATOR', 'REGIONAL_LEADER', 'ZONAL_LEADER')
        AND mr.revoked_at IS NULL
    )
);

-- Weekly meetings: Group leaders can manage their group meetings
CREATE POLICY "Allow leaders to manage weekly meetings" ON weekly_meetings FOR ALL USING (
    EXISTS (
        SELECT 1 FROM member_roles mr
        JOIN roles r ON mr.role_id = r.role_id
        WHERE mr.user_id = auth.uid()
        AND r.role_name IN ('ADMIN', 'GROUP_LEADER', 'GROUP_HOST', 'DEPUTY_GROUP_LEADER')
        AND mr.revoked_at IS NULL
    )
);
CREATE POLICY "Allow all to read weekly meetings" ON weekly_meetings FOR SELECT USING (auth.role() = 'authenticated');

-- Create function to handle new user registration
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    -- Insert new member record
    INSERT INTO members (user_id, first_name, last_name, email_address, is_active, status)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
        COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
        NEW.email,
        true,
        'PENDING'
    );
    
    -- Assign default MEMBER role
    INSERT INTO member_roles (user_id, role_id)
    SELECT NEW.id, role_id
    FROM roles
    WHERE role_name = 'MEMBER';
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to automatically create member record when user signs up
CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Update the log_audit function to handle the audit_logs table properly
CREATE OR REPLACE FUNCTION log_audit(
  p_user_id uuid,
  p_action text,
  p_details jsonb DEFAULT NULL,
  p_ip_address inet DEFAULT NULL,
  p_user_agent text DEFAULT NULL
) RETURNS void AS $$
BEGIN
  INSERT INTO audit_logs (user_id, action, details, ip_address, user_agent)
  VALUES (p_user_id, p_action, p_details, p_ip_address, p_user_agent);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;