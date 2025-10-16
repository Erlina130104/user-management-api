// test-database.ts
// Script untuk test koneksi database

import dotenv from 'dotenv';
import { Sequelize } from 'sequelize';

dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('❌ DATABASE_URL not found in .env file');
  process.exit(1);
}

async function testDatabaseConnection() {
  console.log('🔍 Testing Neon database connection...\n');
  
  // Remove channel_binding if exists
  const cleanUrl = DATABASE_URL.replace('&channel_binding=require', '');
  
  console.log('📋 Connection details:');
  console.log('   Database URL:', cleanUrl.replace(/:[^:@]+@/, ':****@')); // Hide password
  
  const sequelize = new Sequelize(cleanUrl, {
    dialect: 'postgres',
    logging: false,
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: false
      }
    },
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  });

  try {
    // Test connection
    console.log('\n⏳ Connecting to database...');
    await sequelize.authenticate();
    console.log('✅ Database connection successful!\n');

    // Get database info
    console.log('📊 Database Information:');
    
    const [versionResult] = await sequelize.query('SELECT version()');
    const version = (versionResult[0] as any).version;
    console.log('   PostgreSQL:', version.split(' ')[1]);
    
    const [dbResult] = await sequelize.query('SELECT current_database()');
    const dbName = (dbResult[0] as any).current_database;
    console.log('   Database:', dbName);
    
    const [userResult] = await sequelize.query('SELECT current_user');
    const userName = (userResult[0] as any).current_user;
    console.log('   User:', userName);
    
    const [schemaResult] = await sequelize.query('SELECT current_schema()');
    const schemaName = (schemaResult[0] as any).current_schema;
    console.log('   Schema:', schemaName || 'public');

    // Check existing tables
    const [tables] = await sequelize.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);
    
    console.log('\n📋 Existing tables:');
    if (tables.length === 0) {
      console.log('   No tables found (fresh database)');
    } else {
      tables.forEach((table: any) => {
        console.log(`   - ${table.table_name}`);
      });
    }

    // Connection pool info
    console.log('\n🏊 Connection Pool:');
    console.log(`   Max connections: ${sequelize.config.pool?.max || 'N/A'}`);
    console.log(`   Min connections: ${sequelize.config.pool?.min || 'N/A'}`);

    console.log('\n✅ All checks passed! Database is ready.');
    
    await sequelize.close();
    process.exit(0);

  } catch (error) {
    console.error('\n❌ Database connection failed!\n');
    
    if (error instanceof Error) {
      console.error('📋 Error Details:');
      console.error('   Name:', error.name);
      console.error('   Message:', error.message);
      
      console.error('\n🔍 Common Issues:');
      console.error('   1. Wrong DATABASE_URL format');
      console.error('   2. Password contains special characters (need URL encoding)');
      console.error('   3. channel_binding parameter not removed');
      console.error('   4. Neon project suspended or deleted');
      console.error('   5. Network/firewall blocking connection');
      console.error('   6. SSL configuration issue');
      
      if (process.env.NODE_ENV === 'development') {
        console.error('\n📋 Full stack trace:');
        console.error(error.stack);
      }
    }
    
    await sequelize.close();
    process.exit(1);
  }
}

testDatabaseConnection();