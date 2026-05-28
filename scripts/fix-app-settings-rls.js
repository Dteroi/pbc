#!/usr/bin/env node

/**
 * Fix App Settings RLS Script
 * 
 * This script fixes RLS policies and populates app_settings table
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

async function fixAppSettingsRLS() {
  console.log('🔧 Fixing App Settings RLS and Populating Data');
  console.log('===============================================\n');

  // Load environment variables
  const env = loadEnvLocal();
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.log('❌ Missing required environment variables');
    return;
  }

  // Create service role client with bypass RLS
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    db: {
      schema: 'public',
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  console.log('1. Attempting to insert with service role (should bypass RLS):');

  try {
    // First, let's try to insert directly with service role
    const { data, error } = await supabase
      .from('app_settings')
      .insert([{
        logo_url: '/logo.svg',
        background_image_url: '/auth-bg.jpg',
        app_name: 'Church Portal',
        primary_color: '#3b82f6'
      }])
      .select();

    if (error) {
      console.log(`   ❌ Service role insert failed: ${error.message}`);
      console.log(`   📝 Error code: ${error.code}`);
      
      // Try using raw SQL instead
      console.log('\n2. Trying raw SQL approach:');
      
      const { data: sqlData, error: sqlError } = await supabase.rpc('exec_sql', {
        sql: `
          INSERT INTO app_settings (logo_url, background_image_url, app_name, primary_color)
          SELECT '/logo.svg', '/auth-bg.jpg', 'Church Portal', '#3b82f6'
          WHERE NOT EXISTS (SELECT 1 FROM app_settings);
        `
      });

      if (sqlError) {
        console.log(`   ❌ SQL approach failed: ${sqlError.message}`);
        
        // Let's try a different approach - disable RLS temporarily
        console.log('\n3. Manual SQL execution needed:');
        console.log('   📝 You need to run this SQL directly in Supabase SQL Editor:');
        console.log('');
        console.log('   ```sql');
        console.log('   -- Temporarily disable RLS to insert default data');
        console.log('   ALTER TABLE app_settings DISABLE ROW LEVEL SECURITY;');
        console.log('   ');
        console.log('   -- Insert default settings');
        console.log('   INSERT INTO app_settings (logo_url, background_image_url, app_name, primary_color)');
        console.log('   SELECT \'/logo.svg\', \'/auth-bg.jpg\', \'Church Portal\', \'#3b82f6\'');
        console.log('   WHERE NOT EXISTS (SELECT 1 FROM app_settings);');
        console.log('   ');
        console.log('   -- Re-enable RLS');
        console.log('   ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;');
        console.log('   ```');
        console.log('');
        console.log('   🌐 Go to: https://supabase.com/dashboard/project/spblchjceiuryqmgxrun/sql');
        
      } else {
        console.log('   ✅ SQL approach worked');
      }
      
    } else {
      console.log('   ✅ Service role insert successful');
      console.log(`   📝 Inserted: ${JSON.stringify(data[0], null, 2)}`);
    }

  } catch (err) {
    console.log(`   ❌ Unexpected error: ${err.message}`);
  }

  console.log('\n4. Testing app_settings access:');
  
  try {
    const { data: testData, error: testError } = await supabase
      .from('app_settings')
      .select('*')
      .single();

    if (testError) {
      if (testError.code === 'PGRST116') {
        console.log('   ❌ Table is still empty - manual SQL insertion needed');
      } else {
        console.log(`   ❌ Access test failed: ${testError.message}`);
      }
    } else {
      console.log('   ✅ App settings access works');
      console.log('   🎉 The 406 errors should now be fixed!');
    }
  } catch (err) {
    console.log(`   ❌ Test error: ${err.message}`);
  }
}

// Run the script
fixAppSettingsRLS().catch(console.error);