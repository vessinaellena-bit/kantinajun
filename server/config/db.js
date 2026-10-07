const { Pool } = require('pg');
require('dotenv').config();

// PostgreSQL / Supabase Connection Configuration
const isSupabaseOrCloud = Boolean(process.env.DATABASE_URL || process.env.DB_HOST?.includes('supabase'));

const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432', 10),
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'kantin_sekolah_db',
      ssl: isSupabaseOrCloud ? { rejectUnauthorized: false } : false,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    };

const pool = new Pool(poolConfig);

pool.on('connect', () => {
  console.log('✅ Connected to PostgreSQL / Supabase Database');
});

pool.on('error', (err) => {
  console.error('⚠️ PostgreSQL / Supabase Error:', err.message);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};

