// src/config/database.ts
// Database configuration for Neon PostgreSQL

import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';

dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  throw new Error('DATABASE_URL is not defined in environment variables');
}

/**
 * Sequelize instance untuk Neon Database
 * Neon menggunakan pooled connection untuk better performance
 */
export const sequelize = new Sequelize(DATABASE_URL, {
  dialect: 'postgres',
  
  // Logging
  logging: process.env.NODE_ENV === 'development' ? console.log : false,
  
  // Connection pool configuration
  // Neon pooler sudah handle pooling, tapi kita tetap set limit
  pool: {
    max: 5,        // Max 5 connections (Neon free tier limit)
    min: 0,        // Min 0 connections
    acquire: 30000, // 30 seconds timeout
    idle: 10000    // Close idle connections after 10s
  },
  
  // SSL Configuration (Required for Neon)
  dialectOptions: {
    ssl: {
      require: true,
      rejectUnauthorized: false // Neon uses self-signed certificates
    }
  },
  
  // Timezone (optional, default UTC)
  timezone: '+07:00', // Jakarta timezone
  
  // Query options
  define: {
    timestamps: true,      // Enable createdAt & updatedAt
    underscored: false,    // Use camelCase (not snake_case)
    freezeTableName: true  // Don't pluralize table names
  }
});

/**
 * Test database connection
 */
export const testConnection = async (): Promise<void> => {
  try {
    await sequelize.authenticate();
    console.log('✅ Neon database connection established successfully');
    
    // Get database info
    const [results] = await sequelize.query('SELECT version()');
    console.log('📊 PostgreSQL version:', (results[0] as any).version.split(' ')[1]);
    
  } catch (error) {
    console.error('❌ Unable to connect to Neon database:');
    
    if (error instanceof Error) {
      console.error('   Error:', error.message);
      
      // Troubleshooting hints
      console.error('\n🔍 Troubleshooting:');
      console.error('   1. Check DATABASE_URL in .env file');
      console.error('   2. Remove &channel_binding=require from URL');
      console.error('   3. Verify Neon project is active');
      console.error('   4. Check internet connection');
      console.error('   5. Verify database credentials');
    }
    
    throw error;
  }
};

/**
 * Sync database models
 * WARNING: Never use force: true in production!
 */
export const syncDatabase = async (): Promise<void> => {
  try {
    const isDevelopment = process.env.NODE_ENV === 'development';
    
    await sequelize.sync({ 
      force: false,           // NEVER drop tables
      alter: isDevelopment    // Auto-update schema (development only)
    });
    
    console.log('✅ Database models synchronized');
    
    if (isDevelopment) {
      console.log('⚠️  Using alter mode (development only)');
    }
    
  } catch (error) {
    console.error('❌ Database sync failed:', error);
    throw error;
  }
};