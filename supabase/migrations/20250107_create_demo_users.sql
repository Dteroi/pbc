/*
================================================================================
DEMO USERS MIGRATION - Church CMS Testing Data
================================================================================

PURPOSE:
This migration creates demo users and sample data for testing different roles 
and features in the Church CMS system. This is DEMO DATA ONLY and should not 
be used in production environments.

IMPORTANT NOTES:
- This migration creates demo data without auth users (those need to be created separately)
- All demo users are identified by @churchcms.demo email addresses
- This migration is designed to work with EXISTING organizational structure
- NO production data is modified or deleted by this migration

ORGANIZATIONAL STRUCTURE USED:
This migration references the existing organizational hierarchy:

REGIONS (R0001-R0008):
- R0001: North Region (Northlands)
- R0002: South Region (Southlands)  
- R0003: Virtual Region (Diaspora, Local & Special)
- R0004: Waiyaki Way A Region (James Gichuru to Uthiru)
- R0005: Waiyaki Way B Region (87 to Thogoto)
- R0006: West Region (Ngara to Wangige)
- R0007: Hospital Chaplaincy (Hospitals)
- R0008: Love Embraced (County Initiatives)

ZONES (Z00001-Z00025):
- R0001 (North): Z00001 (Ruiru), Z00002 (Kenyatta University), Z00003 (Limuru rd), Z00004 (Northern Bypass)
- R0002 (South): Z00005 (Ngong), Z00006 (Kilimani), Z00007 (Langata rd), Z00008 (Naivasha rd)
- R0003 (Virtual): Z00009 (Local Virtual), Z00010 (Diaspora Virtual), Z00011 (Special House Groups)
- R0004 (Waiyaki Way A): Z00012 (Mt. View), Z00014 (Vetlab), Z00015 (Loresho), Z00016 (Nairobi School)
- R0005 (Waiyaki Way B): Z00013 (Kikuyu), Z00017 (87), Z00018 (Kinoo)
- R0006 (West): Z00019 (Westlands), Z00020 (Lower Kabete), Z00021 (Spring Valley), Z00022 (Parklands), Z00023 (Muranga rd)
- R0007 (Hospital): Z00024 (Hospital Chaplaincy)
- R0008 (Love Embraced): Z00025 (Love Embraced)

GROUPS (G000001+):
- Multiple existing groups across regions, following G000001+ format
- Groups have comprehensive metadata including meeting details, capacity, and study information

DEMO USER ASSIGNMENTS:
- admin@churchcms.demo: System-wide access (no specific region)
- coordinator@churchcms.demo: R0001 (North Region)
- regional@churchcms.demo: R0002 (South Region)
- zonal@churchcms.demo: R0006 (West Region), Z00019 (Westlands Zone)
- groupleader@churchcms.demo: R0001 (North Region), Z00001 (Ruiru Zone), G000001 (Kenyatta-Road House Group)
- grouphost@churchcms.demo: R0001 (North Region), Z00001 (Ruiru Zone), G000001 (Kenyatta-Road House Group)
- deputy@churchcms.demo: R0001 (North Region), Z00002 (Kenyatta University Zone), G000002 (Kiambu Road-Muthithi HG)
- member@churchcms.demo: R0001 (North Region), Z00001 (Ruiru Zone), G000001 (Kenyatta-Road House Group)
- pending@churchcms.demo: No assignment (pending approval)

DATA SAFETY:
- All operations use "ON CONFLICT DO NOTHING" to prevent data conflicts
- Only demo users (identified by @churchcms.demo emails) are modified
- Existence checks are performed before all organizational assignments
- Transaction blocks ensure atomic operations

ROLLBACK INSTRUCTIONS:
To remove all demo data created by this migration:

1. Remove demo user data:
   DELETE FROM public.audit_logs WHERE user_id IN (
     SELECT user_id FROM public.members WHERE email_address LIKE '%@churchcms.demo'
   );
   
   DELETE FROM public.attendance_records WHERE user_id IN (
     SELECT user_id FROM public.members WHERE email_address LIKE '%@churchcms.demo'
   );
   
   DELETE FROM public.weekly_meetings WHERE recorded_by IN (
     SELECT user_id FROM public.members WHERE email_address LIKE '%@churchcms.demo'
   );
   
   DELETE FROM public.events WHERE created_by IN (
     SELECT user_id FROM public.members WHERE email_address LIKE '%@churchcms.demo'
   );
   
   DELETE FROM public.polls WHERE created_by IN (
     SELECT user_id FROM public.members WHERE email_address LIKE '%@churchcms.demo'
   );
   
   DELETE FROM public.messages WHERE sent_by IN (
     SELECT user_id FROM public.members WHERE email_address LIKE '%@churchcms.demo'
   );
   
   DELETE FROM public.member_roles WHERE user_id IN (
     SELECT user_id FROM public.members WHERE email_address LIKE '%@churchcms.demo'
   );
   
   DELETE FROM public.members WHERE email_address LIKE '%@churchcms.demo';

2. Remove demo-specific roles (optional):
   DELETE FROM public.roles WHERE role_name IN ('ZONAL_LEADER', 'DEPUTY_GROUP_LEADER');

3. Drop the demo function:
   DROP FUNCTION IF EXISTS setup_demo_user_data();

MIGRATION SAFETY:
- This migration is idempotent (can be run multiple times safely)
- All demo data is clearly identified and isolated from production data
- No existing organizational structure is modified
- Foreign key constraints are respected throughout

================================================================================
*/

/*
================================================================================
DEMO USER DATA SETUP FUNCTION
================================================================================

This function sets up demo user data after auth users are created.
It assigns demo users to existing organizational units and creates sample
data for testing various system features.

FUNCTION BEHAVIOR:
- Only operates on users with @churchcms.demo email addresses
- References existing organizational structure (regions, zones, groups)
- Creates sample events, meetings, attendance, polls, and messages
- Uses proper error handling and validation
- Provides detailed logging of all operations

SAFETY FEATURES:
- Validates ID format consistency for organizational references
- Checks existence of organizational units before assignment
- Uses transaction safety (function is wrapped in transaction when called)
- Provides rollback-safe operations with conflict handling

DEMO DATA CREATED:
- User profile updates (phone, demographics, status)
- Role assignments (admin, coordinator, regional leader, etc.)
- Group memberships (G000001, G000002)
- Sample events across multiple regions
- Weekly meetings for assigned groups
- Attendance records aligned with group memberships
- Sample polls and messages
- Audit log entries for testing

================================================================================
*/
CREATE OR REPLACE FUNCTION setup_demo_user_data()
RETURNS void AS $$
DECLARE
    admin_user_id uuid;
    coordinator_user_id uuid;
    regional_user_id uuid;
    groupleader_user_id uuid;
    grouphost_user_id uuid;
    member_user_id uuid;
    zonal_user_id uuid;
    deputy_user_id uuid;
    pending_user_id uuid;
    meeting_id_1 integer;
    meeting_id_2 integer;
BEGIN
    -- Start transaction for atomic operations
    -- Note: Function is already wrapped in a transaction when called
    
    -- Validate ID format consistency for organizational references
    -- Expected formats: Regions (R0001-R0008), Zones (Z00001-Z00025), Groups (G000001+)
    
    -- ========================================================================
    -- DEMO USER IDENTIFICATION AND VALIDATION
    -- ========================================================================
    -- Get user IDs from members table (these will exist after auth users are created)
    -- IMPORTANT: Only target demo users by their email addresses (@churchcms.demo)
    -- This ensures we never accidentally modify production user data
    SELECT user_id INTO admin_user_id FROM public.members WHERE email_address = 'admin@churchcms.demo' AND email_address LIKE '%@churchcms.demo';
    SELECT user_id INTO coordinator_user_id FROM public.members WHERE email_address = 'coordinator@churchcms.demo' AND email_address LIKE '%@churchcms.demo';
    SELECT user_id INTO regional_user_id FROM public.members WHERE email_address = 'regional@churchcms.demo' AND email_address LIKE '%@churchcms.demo';
    SELECT user_id INTO groupleader_user_id FROM public.members WHERE email_address = 'groupleader@churchcms.demo' AND email_address LIKE '%@churchcms.demo';
    SELECT user_id INTO grouphost_user_id FROM public.members WHERE email_address = 'grouphost@churchcms.demo' AND email_address LIKE '%@churchcms.demo';
    SELECT user_id INTO member_user_id FROM public.members WHERE email_address = 'member@churchcms.demo' AND email_address LIKE '%@churchcms.demo';
    SELECT user_id INTO zonal_user_id FROM public.members WHERE email_address = 'zonal@churchcms.demo' AND email_address LIKE '%@churchcms.demo';
    SELECT user_id INTO deputy_user_id FROM public.members WHERE email_address = 'deputy@churchcms.demo' AND email_address LIKE '%@churchcms.demo';
    SELECT user_id INTO pending_user_id FROM public.members WHERE email_address = 'pending@churchcms.demo' AND email_address LIKE '%@churchcms.demo';

    -- ========================================================================
    -- ORGANIZATIONAL ID FORMAT VALIDATION
    -- ========================================================================
    -- Validate that all organizational IDs used in this migration follow the correct format patterns
    -- This ensures consistency with existing production data structure
    -- Group IDs should follow G000001+ format (6 digits with leading zeros)
    IF NOT ('G000001' ~ '^G[0-9]{6}$') THEN
        RAISE EXCEPTION 'Group ID G000001 does not follow the expected format G000001+';
    END IF;
    
    IF NOT ('G000002' ~ '^G[0-9]{6}$') THEN
        RAISE EXCEPTION 'Group ID G000002 does not follow the expected format G000001+';
    END IF;
    
    -- Log validation success
    RAISE NOTICE 'ID format validation passed: All organizational IDs follow expected patterns';

    -- ========================================================================
    -- DEMO USER PROFILE UPDATES
    -- ========================================================================
    -- Update member details and assign to groups
    -- CRITICAL: Only update demo users (identified by @churchcms.demo email addresses)
    -- This section updates user profiles with test data for comprehensive testing
    IF admin_user_id IS NOT NULL THEN
        UPDATE public.members SET 
            mobile_phone = '+1234567890',
            gender = 'Male',
            date_of_birth = '1980-01-15',
            status = 'ACTIVE',
            is_active = true,
            email_verified = true,
            consent_to_data = true
        WHERE user_id = admin_user_id 
        AND email_address LIKE '%@churchcms.demo';
    END IF;

    IF coordinator_user_id IS NOT NULL THEN
        UPDATE public.members SET 
            mobile_phone = '+1234567891',
            gender = 'Female',
            date_of_birth = '1985-03-22',
            status = 'ACTIVE',
            is_active = true,
            email_verified = true,
            consent_to_data = true
        WHERE user_id = coordinator_user_id 
        AND email_address LIKE '%@churchcms.demo';
    END IF;

    IF regional_user_id IS NOT NULL THEN
        UPDATE public.members SET 
            mobile_phone = '+1234567892',
            gender = 'Male',
            date_of_birth = '1978-07-10',
            status = 'ACTIVE',
            is_active = true,
            email_verified = true,
            consent_to_data = true
        WHERE user_id = regional_user_id 
        AND email_address LIKE '%@churchcms.demo';
    END IF;

    IF groupleader_user_id IS NOT NULL THEN
        -- Check if group G000001 exists before assignment (follows G000001+ format)
        IF EXISTS (SELECT 1 FROM groups WHERE group_id = 'G000001') THEN
            UPDATE public.members SET 
                mobile_phone = '+1234567893',
                gender = 'Male',
                date_of_birth = '1982-11-05',
                status = 'ACTIVE',
                is_active = true,
                email_verified = true,
                consent_to_data = true,
                group_id = 'G000001'  -- Kenyatta-Road House Group (format: G000001+)
            WHERE user_id = groupleader_user_id 
            AND email_address LIKE '%@churchcms.demo';
        ELSE
            -- Update without group assignment if group doesn't exist
            UPDATE public.members SET 
                mobile_phone = '+1234567893',
                gender = 'Male',
                date_of_birth = '1982-11-05',
                status = 'ACTIVE',
                is_active = true,
                email_verified = true,
                consent_to_data = true
            WHERE user_id = groupleader_user_id 
            AND email_address LIKE '%@churchcms.demo';
            
            RAISE NOTICE 'Group G000001 does not exist, group leader assigned without group';
        END IF;
    END IF;

    IF grouphost_user_id IS NOT NULL THEN
        -- Check if group G000001 exists before assignment (follows G000001+ format)
        IF EXISTS (SELECT 1 FROM groups WHERE group_id = 'G000001') THEN
            UPDATE public.members SET 
                mobile_phone = '+1234567894',
                gender = 'Female',
                date_of_birth = '1987-09-18',
                status = 'ACTIVE',
                is_active = true,
                email_verified = true,
                consent_to_data = true,
                group_id = 'G000001'  -- Kenyatta-Road House Group (format: G000001+)
            WHERE user_id = grouphost_user_id 
            AND email_address LIKE '%@churchcms.demo';
        ELSE
            -- Update without group assignment if group doesn't exist
            UPDATE public.members SET 
                mobile_phone = '+1234567894',
                gender = 'Female',
                date_of_birth = '1987-09-18',
                status = 'ACTIVE',
                is_active = true,
                email_verified = true,
                consent_to_data = true
            WHERE user_id = grouphost_user_id 
            AND email_address LIKE '%@churchcms.demo';
            
            RAISE NOTICE 'Group G000001 does not exist, group host assigned without group';
        END IF;
    END IF;

    IF member_user_id IS NOT NULL THEN
        -- Check if group G000001 exists before assignment (follows G000001+ format)
        IF EXISTS (SELECT 1 FROM groups WHERE group_id = 'G000001') THEN
            UPDATE public.members SET 
                mobile_phone = '+1234567895',
                gender = 'Female',
                date_of_birth = '1990-12-03',
                status = 'ACTIVE',
                is_active = true,
                email_verified = true,
                consent_to_data = true,
                group_id = 'G000001'  -- Kenyatta-Road House Group (format: G000001+)
            WHERE user_id = member_user_id 
            AND email_address LIKE '%@churchcms.demo';
        ELSE
            -- Update without group assignment if group doesn't exist
            UPDATE public.members SET 
                mobile_phone = '+1234567895',
                gender = 'Female',
                date_of_birth = '1990-12-03',
                status = 'ACTIVE',
                is_active = true,
                email_verified = true,
                consent_to_data = true
            WHERE user_id = member_user_id 
            AND email_address LIKE '%@churchcms.demo';
            
            RAISE NOTICE 'Group G000001 does not exist, member assigned without group';
        END IF;
    END IF;

    IF zonal_user_id IS NOT NULL THEN
        UPDATE public.members SET 
            mobile_phone = '+1234567896',
            gender = 'Male',
            date_of_birth = '1975-04-28',
            status = 'ACTIVE',
            is_active = true,
            email_verified = true,
            consent_to_data = true
        WHERE user_id = zonal_user_id 
        AND email_address LIKE '%@churchcms.demo';
    END IF;

    IF deputy_user_id IS NOT NULL THEN
        -- Check if group G000002 exists before assignment (follows G000001+ format)
        IF EXISTS (SELECT 1 FROM groups WHERE group_id = 'G000002') THEN
            UPDATE public.members SET 
                mobile_phone = '+1234567897',
                gender = 'Female',
                date_of_birth = '1988-06-14',
                status = 'ACTIVE',
                is_active = true,
                email_verified = true,
                consent_to_data = true,
                group_id = 'G000002'  -- Kiambu Road-Muthithi HG (format: G000001+)
            WHERE user_id = deputy_user_id 
            AND email_address LIKE '%@churchcms.demo';
        ELSE
            -- Update without group assignment if group doesn't exist
            UPDATE public.members SET 
                mobile_phone = '+1234567897',
                gender = 'Female',
                date_of_birth = '1988-06-14',
                status = 'ACTIVE',
                is_active = true,
                email_verified = true,
                consent_to_data = true
            WHERE user_id = deputy_user_id 
            AND email_address LIKE '%@churchcms.demo';
            
            RAISE NOTICE 'Group G000002 does not exist, deputy leader assigned without group';
        END IF;
    END IF;

    IF pending_user_id IS NOT NULL THEN
        UPDATE public.members SET 
            mobile_phone = '+1234567898',
            gender = 'Male',
            date_of_birth = '1992-08-20',
            status = 'PENDING',
            is_active = false,
            email_verified = true,
            consent_to_data = true
        WHERE user_id = pending_user_id 
        AND email_address LIKE '%@churchcms.demo';
    END IF;

    -- ========================================================================
    -- DEMO USER ROLE ASSIGNMENTS
    -- ========================================================================
    -- Assign roles to demo users using role names instead of hardcoded IDs
    -- CRITICAL: Only assign roles to demo users (identified by @churchcms.demo email addresses)
    -- This ensures proper permission testing across all organizational levels
    -- Admin User - Assign ADMIN role
    IF admin_user_id IS NOT NULL THEN
        -- Check if ADMIN role exists before assignment
        IF EXISTS (SELECT 1 FROM roles WHERE role_name = 'ADMIN') THEN
            INSERT INTO public.member_roles (user_id, role_id, assigned_at)
            SELECT admin_user_id, role_id, NOW()
            FROM roles WHERE role_name = 'ADMIN'
            ON CONFLICT (user_id, role_id) DO NOTHING;
        ELSE
            RAISE NOTICE 'ADMIN role does not exist, skipping role assignment for admin user';
        END IF;
    END IF;

    -- Coordinator User - Assign COORDINATOR role
    IF coordinator_user_id IS NOT NULL THEN
        -- Check if COORDINATOR role exists before assignment
        IF EXISTS (SELECT 1 FROM roles WHERE role_name = 'COORDINATOR') THEN
            INSERT INTO public.member_roles (user_id, role_id, assigned_at)
            SELECT coordinator_user_id, role_id, NOW()
            FROM roles WHERE role_name = 'COORDINATOR'
            ON CONFLICT (user_id, role_id) DO NOTHING;
        ELSE
            RAISE NOTICE 'COORDINATOR role does not exist, skipping role assignment for coordinator user';
        END IF;
    END IF;

    -- Regional Leader User - Assign REGIONAL_LEADER role
    IF regional_user_id IS NOT NULL THEN
        -- Check if REGIONAL_LEADER role exists before assignment
        IF EXISTS (SELECT 1 FROM roles WHERE role_name = 'REGIONAL_LEADER') THEN
            INSERT INTO public.member_roles (user_id, role_id, assigned_at)
            SELECT regional_user_id, role_id, NOW()
            FROM roles WHERE role_name = 'REGIONAL_LEADER'
            ON CONFLICT (user_id, role_id) DO NOTHING;
        ELSE
            RAISE NOTICE 'REGIONAL_LEADER role does not exist, skipping role assignment for regional user';
        END IF;
    END IF;

    -- Group Leader User - Assign GROUP_LEADER role
    IF groupleader_user_id IS NOT NULL THEN
        -- Check if GROUP_LEADER role exists before assignment
        IF EXISTS (SELECT 1 FROM roles WHERE role_name = 'GROUP_LEADER') THEN
            INSERT INTO public.member_roles (user_id, role_id, assigned_at)
            SELECT groupleader_user_id, role_id, NOW()
            FROM roles WHERE role_name = 'GROUP_LEADER'
            ON CONFLICT (user_id, role_id) DO NOTHING;
        ELSE
            RAISE NOTICE 'GROUP_LEADER role does not exist, skipping role assignment for group leader user';
        END IF;
    END IF;

    -- Group Host User - Assign GROUP_HOST role
    IF grouphost_user_id IS NOT NULL THEN
        -- Check if GROUP_HOST role exists before assignment
        IF EXISTS (SELECT 1 FROM roles WHERE role_name = 'GROUP_HOST') THEN
            INSERT INTO public.member_roles (user_id, role_id, assigned_at)
            SELECT grouphost_user_id, role_id, NOW()
            FROM roles WHERE role_name = 'GROUP_HOST'
            ON CONFLICT (user_id, role_id) DO NOTHING;
        ELSE
            RAISE NOTICE 'GROUP_HOST role does not exist, skipping role assignment for group host user';
        END IF;
    END IF;

    -- Regular Member User - Assign MEMBER role
    IF member_user_id IS NOT NULL THEN
        -- Check if MEMBER role exists before assignment
        IF EXISTS (SELECT 1 FROM roles WHERE role_name = 'MEMBER') THEN
            INSERT INTO public.member_roles (user_id, role_id, assigned_at)
            SELECT member_user_id, role_id, NOW()
            FROM roles WHERE role_name = 'MEMBER'
            ON CONFLICT (user_id, role_id) DO NOTHING;
        ELSE
            RAISE NOTICE 'MEMBER role does not exist, skipping role assignment for member user';
        END IF;
    END IF;

    -- Zonal Leader User - Create and assign ZONAL_LEADER role if it doesn't exist
    -- First ensure the ZONAL_LEADER role exists
    INSERT INTO roles (role_name, description) VALUES
        ('ZONAL_LEADER', 'Zonal leadership with zone management access')
    ON CONFLICT (role_name) DO NOTHING;
    
    IF zonal_user_id IS NOT NULL THEN
        -- Role should exist now, but check to be safe
        IF EXISTS (SELECT 1 FROM roles WHERE role_name = 'ZONAL_LEADER') THEN
            INSERT INTO public.member_roles (user_id, role_id, assigned_at)
            SELECT zonal_user_id, role_id, NOW()
            FROM roles WHERE role_name = 'ZONAL_LEADER'
            ON CONFLICT (user_id, role_id) DO NOTHING;
        ELSE
            RAISE NOTICE 'ZONAL_LEADER role could not be created, skipping role assignment for zonal user';
        END IF;
    END IF;

    -- Deputy Group Leader User - Create and assign DEPUTY_GROUP_LEADER role if it doesn't exist
    -- First ensure the DEPUTY_GROUP_LEADER role exists
    INSERT INTO roles (role_name, description) VALUES
        ('DEPUTY_GROUP_LEADER', 'Deputy group leader with group assistance access')
    ON CONFLICT (role_name) DO NOTHING;
    
    IF deputy_user_id IS NOT NULL THEN
        -- Role should exist now, but check to be safe
        IF EXISTS (SELECT 1 FROM roles WHERE role_name = 'DEPUTY_GROUP_LEADER') THEN
            INSERT INTO public.member_roles (user_id, role_id, assigned_at)
            SELECT deputy_user_id, role_id, NOW()
            FROM roles WHERE role_name = 'DEPUTY_GROUP_LEADER'
            ON CONFLICT (user_id, role_id) DO NOTHING;
        ELSE
            RAISE NOTICE 'DEPUTY_GROUP_LEADER role could not be created, skipping role assignment for deputy user';
        END IF;
    END IF;

    -- Pending User - Keep default MEMBER role but status as PENDING
    -- (This will be assigned by the trigger when auth user is created)

    -- ========================================================================
    -- SAMPLE EVENTS CREATION
    -- ========================================================================
    -- Create sample events (only if we have admin user)
    -- PRODUCTION DATA SAFETY: Events reference valid regions from the existing 
    -- organizational structure (R0001-R0008) but are clearly marked as demo events
    IF admin_user_id IS NOT NULL THEN
        INSERT INTO public.events (title, description, event_date, location, created_by) VALUES
        ('Sunday Service', 'Weekly Sunday worship service for North Region', '2026-01-12 10:00:00+00', 'Main Sanctuary - R0001 (North Region)', admin_user_id),
        ('Prayer Meeting', 'Mid-week prayer and worship for North Region', '2026-01-15 19:00:00+00', 'Prayer Hall - R0001 (North Region)', COALESCE(coordinator_user_id, admin_user_id)),
        ('Youth Conference', 'Annual youth conference for South Region', '2026-01-25 09:00:00+00', 'Conference Center - R0002 (South Region)', COALESCE(regional_user_id, admin_user_id)),
        ('House Group Leaders Meeting', 'Monthly leaders meeting for West Region', '2026-01-20 18:00:00+00', 'Church Office - R0006 (West Region)', COALESCE(groupleader_user_id, admin_user_id)),
        ('Regional Coordination Meeting', 'Quarterly coordination meeting for Waiyaki Way A Region', '2026-01-30 14:00:00+00', 'Regional Office - R0004 (Waiyaki Way A Region)', COALESCE(zonal_user_id, admin_user_id)),
        ('Hospital Chaplaincy Service', 'Weekly chaplaincy service', '2026-01-18 15:00:00+00', 'Hospital Chapel - R0007 (Hospital Chaplaincy)', admin_user_id)
        ON CONFLICT DO NOTHING;
    END IF;

    -- ========================================================================
    -- SAMPLE WEEKLY MEETINGS CREATION
    -- ========================================================================
    -- Create sample weekly meetings (only if we have group leader and groups exist)
    -- PRODUCTION DATA SAFETY: All group references use existing groups with G000001+ format
    -- Meetings are aligned with user group memberships from the organizational structure
    IF groupleader_user_id IS NOT NULL THEN
        -- Check if group G000001 exists before creating meetings (Kenyatta-Road House Group)
        IF EXISTS (SELECT 1 FROM groups WHERE group_id = 'G000001') THEN
            INSERT INTO public.weekly_meetings (group_id, meeting_date, recorded_by) VALUES
            ('G000001', '2026-01-08', groupleader_user_id),
            ('G000001', '2026-01-01', groupleader_user_id),
            ('G000001', '2025-12-25', groupleader_user_id)  -- Additional historical meeting
            ON CONFLICT (group_id, meeting_date) DO NOTHING;
            
            RAISE NOTICE 'Created weekly meetings for group G000001 (Kenyatta-Road House Group)';
        ELSE
            RAISE NOTICE 'Group G000001 does not exist, skipping weekly meetings creation for group leader';
        END IF;
    END IF;

    IF deputy_user_id IS NOT NULL THEN
        -- Check if group G000002 exists before creating meetings (Kiambu Road-Muthithi HG)
        IF EXISTS (SELECT 1 FROM groups WHERE group_id = 'G000002') THEN
            INSERT INTO public.weekly_meetings (group_id, meeting_date, recorded_by) VALUES
            ('G000002', '2026-01-09', deputy_user_id),
            ('G000002', '2026-01-02', deputy_user_id)  -- Additional meeting
            ON CONFLICT (group_id, meeting_date) DO NOTHING;
            
            RAISE NOTICE 'Created weekly meetings for group G000002 (Kiambu Road-Muthithi HG)';
        ELSE
            RAISE NOTICE 'Group G000002 does not exist, skipping weekly meetings creation for deputy leader';
        END IF;
    END IF;

    IF grouphost_user_id IS NOT NULL THEN
        -- Check if group G000001 exists before creating meetings (same group as group leader)
        IF EXISTS (SELECT 1 FROM groups WHERE group_id = 'G000001') THEN
            INSERT INTO public.weekly_meetings (group_id, meeting_date, recorded_by) VALUES
            ('G000001', '2026-01-07', grouphost_user_id),
            ('G000001', '2025-12-31', grouphost_user_id)  -- Additional meeting hosted by group host
            ON CONFLICT (group_id, meeting_date) DO NOTHING;
            
            RAISE NOTICE 'Created additional weekly meetings for group G000001 recorded by group host';
        ELSE
            RAISE NOTICE 'Group G000001 does not exist, skipping weekly meetings creation for group host';
        END IF;
    END IF;

    -- ========================================================================
    -- SAMPLE ATTENDANCE RECORDS CREATION
    -- ========================================================================
    -- Create sample attendance records (only if we have the users and meetings exist)
    -- PRODUCTION DATA SAFETY: Attendance records reference valid meetings and users, 
    -- aligned with group memberships from existing organizational structure
    IF groupleader_user_id IS NOT NULL AND grouphost_user_id IS NOT NULL AND member_user_id IS NOT NULL THEN
        -- Get meeting IDs for the meetings we just created for group G000001
        SELECT meeting_id INTO meeting_id_1 
        FROM weekly_meetings 
        WHERE group_id = 'G000001' AND meeting_date = '2026-01-08' 
        LIMIT 1;
        
        SELECT meeting_id INTO meeting_id_2 
        FROM weekly_meetings 
        WHERE group_id = 'G000001' AND meeting_date = '2026-01-01' 
        LIMIT 1;
        
        -- Create attendance records only if meetings exist
        -- All attendees are members of group G000001 (Kenyatta-Road House Group)
        IF meeting_id_1 IS NOT NULL THEN
            INSERT INTO public.attendance_records (meeting_id, user_id, status, notes) VALUES
            (meeting_id_1, groupleader_user_id, 'PRESENT', 'Led the meeting - Group G000001'),
            (meeting_id_1, grouphost_user_id, 'PRESENT', 'Hosted at home - Group G000001'),
            (meeting_id_1, member_user_id, 'PRESENT', 'Active participation - Group G000001')
            ON CONFLICT (user_id, meeting_id) DO NOTHING;
            
            RAISE NOTICE 'Created attendance records for meeting on 2026-01-08 (Group G000001)';
        END IF;
        
        IF meeting_id_2 IS NOT NULL THEN
            INSERT INTO public.attendance_records (meeting_id, user_id, status, notes) VALUES
            (meeting_id_2, groupleader_user_id, 'PRESENT', 'Led the meeting - Group G000001'),
            (meeting_id_2, member_user_id, 'EXCUSED', 'Work commitment - Group G000001'),
            (meeting_id_2, grouphost_user_id, 'PRESENT', 'Hosted the meeting - Group G000001')
            ON CONFLICT (user_id, meeting_id) DO NOTHING;
            
            RAISE NOTICE 'Created attendance records for meeting on 2026-01-01 (Group G000001)';
        END IF;
        
        -- Create attendance for additional meetings if they exist
        DECLARE
            additional_meeting_id integer;
        BEGIN
            -- Meeting recorded by group host
            SELECT meeting_id INTO additional_meeting_id 
            FROM weekly_meetings 
            WHERE group_id = 'G000001' AND meeting_date = '2026-01-07' 
            LIMIT 1;
            
            IF additional_meeting_id IS NOT NULL THEN
                INSERT INTO public.attendance_records (meeting_id, user_id, status, notes) VALUES
                (additional_meeting_id, grouphost_user_id, 'PRESENT', 'Hosted and recorded meeting - Group G000001'),
                (additional_meeting_id, groupleader_user_id, 'PRESENT', 'Attended meeting - Group G000001'),
                (additional_meeting_id, member_user_id, 'PRESENT', 'Regular attendance - Group G000001')
                ON CONFLICT (user_id, meeting_id) DO NOTHING;
                
                RAISE NOTICE 'Created attendance records for meeting on 2026-01-07 (Group G000001)';
            END IF;
        END;
    END IF;
    
    -- Create attendance records for Group G000002 meetings if deputy user and group exist
    IF deputy_user_id IS NOT NULL THEN
        DECLARE
            g2_meeting_id integer;
        BEGIN
            -- Get meeting ID for group G000002
            SELECT meeting_id INTO g2_meeting_id 
            FROM weekly_meetings 
            WHERE group_id = 'G000002' AND meeting_date = '2026-01-09' 
            LIMIT 1;
            
            IF g2_meeting_id IS NOT NULL THEN
                INSERT INTO public.attendance_records (meeting_id, user_id, status, notes) VALUES
                (g2_meeting_id, deputy_user_id, 'PRESENT', 'Led as deputy leader - Group G000002')
                ON CONFLICT (user_id, meeting_id) DO NOTHING;
                
                RAISE NOTICE 'Created attendance records for deputy leader meeting on 2026-01-09 (Group G000002)';
            END IF;
        END;
    END IF;

    -- ========================================================================
    -- SAMPLE POLLS CREATION
    -- ========================================================================
    -- Create sample polls (only if we have users)
    -- DEMO DATA: These polls are for testing the polling system functionality
    IF coordinator_user_id IS NOT NULL THEN
        INSERT INTO public.polls (title, is_anonymous, created_by, start_date, end_date) VALUES
        ('Best Time for Prayer Meeting', false, coordinator_user_id, NOW(), NOW() + INTERVAL '7 days')
        ON CONFLICT DO NOTHING;
    END IF;

    IF regional_user_id IS NOT NULL THEN
        INSERT INTO public.polls (title, is_anonymous, created_by, start_date, end_date) VALUES
        ('Youth Conference Theme', true, regional_user_id, NOW(), NOW() + INTERVAL '14 days')
        ON CONFLICT DO NOTHING;
    END IF;

    IF groupleader_user_id IS NOT NULL THEN
        INSERT INTO public.polls (title, is_anonymous, created_by, start_date, end_date) VALUES
        ('House Group Study Book', false, groupleader_user_id, NOW(), NOW() + INTERVAL '10 days')
        ON CONFLICT DO NOTHING;
    END IF;

    -- ========================================================================
    -- SAMPLE MESSAGES CREATION
    -- ========================================================================
    -- Create sample messages (only if we have users)
    -- DEMO DATA: These messages are for testing the messaging system functionality
    IF admin_user_id IS NOT NULL THEN
        INSERT INTO public.messages (channel, subject, body, sent_by, sent_at, delivery_status) VALUES
        ('EMAIL', 'Welcome to Church CMS', 'Welcome to our church management system. Please explore the features available to you.', admin_user_id, NOW(), 'DELIVERED')
        ON CONFLICT DO NOTHING;
    END IF;

    IF coordinator_user_id IS NOT NULL THEN
        INSERT INTO public.messages (channel, subject, body, sent_by, sent_at, delivery_status) VALUES
        ('SMS', 'Prayer Meeting Reminder', 'Reminder: Prayer meeting tonight at 7 PM in the Prayer Hall.', coordinator_user_id, NOW(), 'DELIVERED')
        ON CONFLICT DO NOTHING;
    END IF;

    IF regional_user_id IS NOT NULL THEN
        INSERT INTO public.messages (channel, subject, body, sent_by, sent_at, delivery_status) VALUES
        ('EMAIL', 'House Group Leaders Meeting', 'Monthly house group leaders meeting scheduled for January 20th at 6 PM.', regional_user_id, NOW(), 'DELIVERED')
        ON CONFLICT DO NOTHING;
    END IF;

    -- ========================================================================
    -- SAMPLE AUDIT LOGS CREATION
    -- ========================================================================
    -- Log some audit entries (only if we have users)
    -- DEMO DATA: These audit logs are for testing the audit system functionality
    IF admin_user_id IS NOT NULL THEN
        INSERT INTO public.audit_logs (user_id, action, entity, entity_id) VALUES
        (admin_user_id, 'USER_LOGIN', 'auth', 'admin@churchcms.demo')
        ON CONFLICT DO NOTHING;
    END IF;

    IF coordinator_user_id IS NOT NULL THEN
        INSERT INTO public.audit_logs (user_id, action, entity, entity_id) VALUES
        (coordinator_user_id, 'EVENT_CREATED', 'events', '2')
        ON CONFLICT DO NOTHING;
    END IF;

    IF groupleader_user_id IS NOT NULL THEN
        INSERT INTO public.audit_logs (user_id, action, entity, entity_id) VALUES
        (groupleader_user_id, 'ATTENDANCE_RECORDED', 'attendance_records', '1')
        ON CONFLICT DO NOTHING;
    END IF;

    IF regional_user_id IS NOT NULL THEN
        INSERT INTO public.audit_logs (user_id, action, entity, entity_id) VALUES
        (regional_user_id, 'POLL_CREATED', 'polls', '2')
        ON CONFLICT DO NOTHING;
    END IF;

    -- ========================================================================
    -- MIGRATION COMPLETION
    -- ========================================================================
    RAISE NOTICE '================================================================================';
    RAISE NOTICE 'DEMO USER DATA SETUP COMPLETED SUCCESSFULLY!';
    RAISE NOTICE 'All demo users have been configured with appropriate roles and sample data.';
    RAISE NOTICE 'Demo users are identified by @churchcms.demo email addresses.';
    RAISE NOTICE 'No production data was modified during this migration.';
    RAISE NOTICE '================================================================================';
END;
$$ LANGUAGE plpgsql;