#!/usr/bin/env node

/**
 * Populate App Settings Script
 * 
 * This script populates the app_settings table with default data
 * to fix the 406 errors caused by empty table.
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

async function populateAppSettings() {
  console.log('🔧 Populating App Settings Table');
  console.log('=================================\n');

  // Load environment variables
  const env = loadEnvLocal();
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.log('❌ Missing required environment variables');
    return;
  }

  // Create service role client (has elevated permissions)
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  console.log('1. Checking current app_settings data:');
  
  try {
    // Check if data already exists
    const { data: existingData, error: checkError } = await supabase
      .from('app_settings')
      .select('*');

    if (checkError) {
      console.log(`   ❌ Error checking existing data: ${checkError.message}`);
      return;
    }

    console.log(`   📝 Found ${existingData.length} existing records`);

    if (existingData.length > 0) {
      console.log('   ✅ App settings already populated');
      console.log(`   📝 Current settings: ${JSON.stringify(existingData[0], null, 2)}`);
      return;
    }

    console.log('\n2. Inserting default app settings:');

    // Insert default settings
    const defaultSettings = {
      logo_url: '/logo.svg',
      background_image_url: '/auth-bg.jpg',
      app_name: 'Church Portal',
      primary_color: '#3b82f6'
    };

    const { data, error } = await supabase
      .from('app_settings')
      .insert([defaultSettings])
      .select();

    if (error) {
      console.log(`   ❌ Error inserting settings: ${error.message}`);
      console.log(`   📝 Error code: ${error.code}`);
      console.log(`   📝 Error details: ${error.details}`);
      return;
    }

    console.log('   ✅ Default app settings inserted successfully');
    console.log(`   📝 Inserted data: ${JSON.stringify(data[0], null, 2)}`);

    console.log('\n3. Verifying the fix:');

    // Test the query that was failing
    const { data: testData, error: testError } = await supabase
      .from('app_settings')
      .select('*')
      .single();

    if (testError) {
      console.log(`   ❌ Verification failed: ${testError.message}`);
    } else {
      console.log('   ✅ App settings query now works correctly');
      console.log('   🎉 This should fix the 406 errors in your application');
    }

  } catch (err) {
    console.log(`   ❌ Unexpected error: ${err.message}`);
  }

  console.log('\n📋 Next Steps:');
  console.log('==============');
  console.log('1. Restart your Next.js application');
  console.log('2. The 406 errors for app_settings should be resolved');
  console.log('3. Test the application to verify the fix');
}

// Run the script
populateAppSettings().catch(console.error);