/**
 * Script to create demo auth users in Supabase and set up demo data
 * Run this after the demo users migration to create corresponding auth users
 * 
 * Usage: node scripts/create-demo-auth-users.js
 * 
 * Make sure to set your environment variables:
 * - NEXT_PUBLIC_SUPABASE_URL
 * - SUPABASE_SERVICE_ROLE_KEY
 */

const { createClient } = require('@supabase/supabase-js');

// Demo users configuration
const demoUsers = [
  {
    email: 'admin@churchcms.demo',
    password: 'admin123!',
    firstName: 'John',
    lastName: 'Administrator',
    role: 'ADMIN'
  },
  {
    email: 'coordinator@churchcms.demo',
    password: 'coord123!',
    firstName: 'Sarah',
    lastName: 'Coordinator',
    role: 'COORDINATOR'
  },
  {
    email: 'regional@churchcms.demo',
    password: 'region123!',
    firstName: 'Michael',
    lastName: 'Regional',
    role: 'REGIONAL_LEADER'
  },
  {
    email: 'groupleader@churchcms.demo',
    password: 'leader123!',
    firstName: 'David',
    lastName: 'Leader',
    role: 'GROUP_LEADER'
  },
  {
    email: 'grouphost@churchcms.demo',
    password: 'host123!',
    firstName: 'Lisa',
    lastName: 'Host',
    role: 'GROUP_HOST'
  },
  {
    email: 'member@churchcms.demo',
    password: 'member123!',
    firstName: 'Emma',
    lastName: 'Member',
    role: 'MEMBER'
  },
  {
    email: 'zonal@churchcms.demo',
    password: 'zonal123!',
    firstName: 'James',
    lastName: 'Zonal',
    role: 'Zonal Leader'
  },
  {
    email: 'deputy@churchcms.demo',
    password: 'deputy123!',
    firstName: 'Rachel',
    lastName: 'Deputy',
    role: 'Deputy Group Leader'
  },
  {
    email: 'pending@churchcms.demo',
    password: 'pending123!',
    firstName: 'Alex',
    lastName: 'Pending',
    role: 'MEMBER'
  }
];

async function createDemoAuthUsers() {
  // Check for required environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('❌ Missing required environment variables:');
    console.error('   - NEXT_PUBLIC_SUPABASE_URL');
    console.error('   - SUPABASE_SERVICE_ROLE_KEY');
    console.error('\nPlease set these in your .env.local file or environment.');
    process.exit(1);
  }

  // Create Supabase client with service role key
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  console.log('🚀 Creating demo auth users...\n');

  let successCount = 0;
  let errorCount = 0;

  for (const user of demoUsers) {
    try {
      console.log(`Creating user: ${user.email} (${user.role})`);

      // Create auth user
      const { data, error } = await supabase.auth.admin.createUser({
        email: user.email,
        password: user.password,
        email_confirm: true, // Auto-confirm email
        user_metadata: {
          first_name: user.firstName,
          last_name: user.lastName,
          role: user.role
        }
      });

      if (error) {
        if (error.message.includes('User already registered')) {
          console.log(`   ⚠️  User already exists: ${user.email}`);
        } else {
          throw error;
        }
      } else {
        console.log(`   ✅ Created successfully: ${user.email}`);
        successCount++;
      }

    } catch (err) {
      console.error(`   ❌ Error creating ${user.email}:`, err.message);
      errorCount++;
    }
  }

  console.log('\n📊 Auth Users Summary:');
  console.log(`   ✅ Successfully created: ${successCount} users`);
  console.log(`   ❌ Errors: ${errorCount} users`);
  console.log(`   📧 Total processed: ${demoUsers.length} users`);

  // Now set up the demo data
  console.log('\n🔧 Setting up demo user data...');
  
  try {
    const { error: setupError } = await supabase.rpc('setup_demo_user_data');
    
    if (setupError) {
      console.error('❌ Error setting up demo data:', setupError.message);
    } else {
      console.log('✅ Demo user data setup completed successfully!');
    }
  } catch (err) {
    console.error('❌ Error calling setup function:', err.message);
    console.log('💡 You may need to run the setup function manually in Supabase:');
    console.log('   SELECT setup_demo_user_data();');
  }

  if (successCount > 0) {
    console.log('\n🎉 Demo environment created successfully!');
    console.log('\n📋 Login Credentials:');
    demoUsers.forEach(user => {
      console.log(`   ${user.email} / ${user.password} (${user.role})`);
    });
    
    console.log('\n🔗 Next Steps:');
    console.log('   1. Test login with any of the demo accounts');
    console.log('   2. Explore different role capabilities');
    console.log('   3. Test the user approval workflow with pending@churchcms.demo');
    console.log('   4. If demo data setup failed, run: SELECT setup_demo_user_data(); in Supabase');
  }
}

// Run the script
if (require.main === module) {
  createDemoAuthUsers().catch(console.error);
}

module.exports = { createDemoAuthUsers, demoUsers };