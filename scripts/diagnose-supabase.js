#!/usr/bin/env node

/**
 * Supabase Configuration Diagnostic Script
 * 
 * This script helps diagnose Supabase configuration and database issues
 * causing 406 errors and authentication problems.
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Simple .env.local parser
function loadEnvLocal() {
  const envPath = path.join(process.cwd(), '.env.local');
  const env = {};
  
  try {
    const content = fs.readFileSync(envPath, 'utf8');
    const lines = content.split('\n');
    
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        const [key, ...valueParts] = trimmed.split('=');
        if (key && valueParts.length > 0) {
          env[key.trim()] = valueParts.join('=').trim();
        }
      }
    }
  } catch (err) {
    console.log('❌ Could not read .env.local file');
  }
  
  return env;
}

async function diagnoseSupabase() {
  console.log('🔍 Supabase Configuration Diagnostic');
  console.log('=====================================\n');

  // Load environment variables
  const env = loadEnvLocal();

  // Check environment variables
  console.log('1. Environment Variables Check:');
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;

  console.log(`   NEXT_PUBLIC_SUPABASE_URL: ${supabaseUrl ? '✅ Present' : '❌ Missing'}`);
  console.log(`   NEXT_PUBLIC_SUPABASE_ANON_KEY: ${anonKey ? '✅ Present' : '❌ Missing'}`);
  console.log(`   SUPABASE_SERVICE_ROLE_KEY: ${serviceRoleKey ? '✅ Present' : '❌ Missing'}`);

  // Check if service role key is different from anon key
  if (anonKey && serviceRoleKey) {
    if (anonKey === serviceRoleKey) {
      console.log('   ❌ CRITICAL: Service role key is identical to anon key!');
      console.log('   📝 ACTION NEEDED: Get the correct service_role key from Supabase dashboard');
    } else {
      console.log('   ✅ Service role key is different from anon key');
    }
  }

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    console.log('\n❌ Missing required environment variables. Please check your .env.local file.');
    return;
  }

  console.log('\n2. Supabase Client Connection Test:');
  
  // Test anon client
  try {
    const anonClient = createClient(supabaseUrl, anonKey);
    console.log('   ✅ Anon client created successfully');
    
    // Test basic connection
    const { data, error } = await anonClient.from('app_settings').select('count').limit(1);
    if (error) {
      console.log(`   ❌ Anon client query failed: ${error.message}`);
      console.log(`   📝 Error code: ${error.code}`);
      console.log(`   📝 Error details: ${error.details}`);
    } else {
      console.log('   ✅ Anon client can query database');
    }
  } catch (err) {
    console.log(`   ❌ Anon client error: ${err.message}`);
  }

  // Test service role client
  try {
    const serviceClient = createClient(supabaseUrl, serviceRoleKey);
    console.log('   ✅ Service role client created successfully');
    
    // Test basic connection
    const { data, error } = await serviceClient.from('app_settings').select('count').limit(1);
    if (error) {
      console.log(`   ❌ Service role client query failed: ${error.message}`);
      console.log(`   📝 Error code: ${error.code}`);
      console.log(`   📝 Error details: ${error.details}`);
    } else {
      console.log('   ✅ Service role client can query database');
    }
  } catch (err) {
    console.log(`   ❌ Service role client error: ${err.message}`);
  }

  console.log('\n3. Database Schema Check:');
  
  const serviceClient = createClient(supabaseUrl, serviceRoleKey);
  
  // Check for required tables
  const requiredTables = [
    'app_settings',
    'members', 
    'roles',
    'member_roles',
    'regions',
    'zones', 
    'groups',
    'events',
    'polls',
    'messages',
    'weekly_meetings',
    'attendance_records',
    'audit_logs'
  ];

  for (const table of requiredTables) {
    try {
      const { data, error } = await serviceClient.from(table).select('*').limit(1);
      if (error) {
        if (error.code === 'PGRST106') {
          console.log(`   ❌ Table '${table}' does not exist`);
        } else {
          console.log(`   ⚠️  Table '${table}' exists but has issues: ${error.message}`);
        }
      } else {
        console.log(`   ✅ Table '${table}' exists and accessible`);
      }
    } catch (err) {
      console.log(`   ❌ Error checking table '${table}': ${err.message}`);
    }
  }

  console.log('\n4. App Settings Specific Test:');
  
  try {
    const { data, error } = await serviceClient
      .from('app_settings')
      .select('*')
      .single();
      
    if (error) {
      console.log(`   ❌ App settings query failed: ${error.message}`);
      console.log(`   📝 Error code: ${error.code}`);
      console.log(`   📝 This is likely the cause of your 406 errors`);
      
      if (error.code === 'PGRST106') {
        console.log('   📝 ACTION NEEDED: Run the app_settings migration');
      } else if (error.code === 'PGRST301') {
        console.log('   📝 ACTION NEEDED: Check RLS policies for app_settings table');
      }
    } else {
      console.log('   ✅ App settings query successful');
      console.log(`   📝 Found settings: ${JSON.stringify(data, null, 2)}`);
    }
  } catch (err) {
    console.log(`   ❌ App settings test error: ${err.message}`);
  }

  console.log('\n5. Authentication Test:');
  
  try {
    // Test if we can access auth admin functions
    const { data: users, error } = await serviceClient.auth.admin.listUsers();
    
    if (error) {
      console.log(`   ❌ Auth admin access failed: ${error.message}`);
      console.log('   📝 This suggests the service role key is incorrect');
    } else {
      console.log(`   ✅ Auth admin access works (found ${users.users.length} users)`);
      
      // Check for demo users
      const demoUsers = users.users.filter(user => user.email?.includes('@churchcms.demo'));
      console.log(`   📝 Demo users in auth: ${demoUsers.length}`);
      
      if (demoUsers.length === 0) {
        console.log('   📝 ACTION NEEDED: Create demo users in Supabase Auth dashboard');
      }
    }
  } catch (err) {
    console.log(`   ❌ Auth test error: ${err.message}`);
  }

  console.log('\n📋 Summary and Next Steps:');
  console.log('==========================');
  
  if (anonKey === serviceRoleKey) {
    console.log('🚨 CRITICAL ISSUE: Fix the service role key first!');
    console.log('   1. Go to https://supabase.com/dashboard/project/spblchjceiuryqmgxrun');
    console.log('   2. Navigate to Settings → API');
    console.log('   3. Copy the service_role key (different from anon key)');
    console.log('   4. Update SUPABASE_SERVICE_ROLE_KEY in .env.local');
    console.log('   5. Restart your application');
  }
  
  console.log('\n🔧 After fixing the service role key, run this script again to check for other issues.');
}

// Run the diagnostic
diagnoseSupabase().catch(console.error);