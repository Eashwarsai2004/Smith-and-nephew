import { Pool } from 'pg';
import sqlite3 from 'sqlite3';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

dotenv.config();

const dbType = process.env.DB_TYPE || 'sqlite';

let pgPool: Pool | null = null;
let sqliteDb: sqlite3.Database | null = null;

if (dbType === 'postgres') {
  console.log('Connecting to PostgreSQL database...');
  pgPool = new Pool({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432'),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });
} else {
  const sqlitePath = path.resolve(
    __dirname,
    '../../',
    process.env.SQLITE_DB_PATH || './sales_analytics.db'
  );
  console.log(`Connecting to SQLite database at: ${sqlitePath}`);
  
  // Ensure directory exists
  const dir = path.dirname(sqlitePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  sqliteDb = new sqlite3.Database(sqlitePath, (err) => {
    if (err) {
      console.error('Error opening SQLite database:', err.message);
    } else {
      console.log('SQLite database opened successfully.');
    }
  });
}

// Convert PG style query ($1, $2) to SQLite style (?)
function convertPgQueryToSqlite(sql: string): string {
  return sql.replace(/\$\d+/g, '?');
}

/**
 * Execute a SQL query and return rows.
 */
export async function dbQuery<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  if (dbType === 'postgres') {
    if (!pgPool) throw new Error('Postgres pool not initialized');
    const res = await pgPool.query(sql, params);
    return res.rows as T[];
  } else {
    if (!sqliteDb) throw new Error('SQLite database not initialized');
    const sqliteSql = convertPgQueryToSqlite(sql);
    return new Promise<T[]>((resolve, reject) => {
      sqliteDb!.all(sqliteSql, params, (err, rows) => {
        if (err) {
          console.error(`SQLite query error: ${err.message} \nQuery: ${sqliteSql}`);
          reject(err);
        } else {
          resolve(rows as T[]);
        }
      });
    });
  }
}

/**
 * Run a command query (INSERT, UPDATE, DELETE, CREATE TABLE)
 */
export async function dbExecute(sql: string, params: any[] = []): Promise<{ rowsAffected: number; lastInsertId?: any }> {
  if (dbType === 'postgres') {
    if (!pgPool) throw new Error('Postgres pool not initialized');
    const res = await pgPool.query(sql, params);
    return { rowsAffected: res.rowCount || 0 };
  } else {
    if (!sqliteDb) throw new Error('SQLite database not initialized');
    const sqliteSql = convertPgQueryToSqlite(sql);
    return new Promise((resolve, reject) => {
      sqliteDb!.run(sqliteSql, params, function (err) {
        if (err) {
          console.error(`SQLite execute error: ${err.message} \nQuery: ${sqliteSql}`);
          reject(err);
        } else {
          resolve({
            rowsAffected: this.changes,
            lastInsertId: this.lastID
          });
        }
      });
    });
  }
}

/**
 * Helper to check DB type
 */
export function isSqlite(): boolean {
  return dbType === 'sqlite';
}

/**
 * Create tables for SQLite if they don't exist yet.
 */
export async function initSqliteSchema(): Promise<void> {
  if (dbType !== 'sqlite') return;
  console.log('Initializing SQLite database schema...');

  await dbExecute(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await dbExecute(`
    CREATE TABLE IF NOT EXISTS dim_date (
      clndr_dt_key INTEGER PRIMARY KEY,
      clndr_dt TEXT UNIQUE NOT NULL,
      yr_num INTEGER NOT NULL,
      mth_num INTEGER NOT NULL,
      mth_name TEXT NOT NULL,
      mth_shrt_name TEXT NOT NULL,
      qtr_num INTEGER NOT NULL,
      wk_of_yr_num INTEGER NOT NULL,
      fiscl_yr_num INTEGER NOT NULL,
      fiscl_qtr_num INTEGER NOT NULL,
      fiscl_prd_name TEXT NOT NULL,
      fiscl_prd_num INTEGER NOT NULL,
      day_name TEXT NOT NULL,
      is_wkday INTEGER NOT NULL
    )
  `);

  await dbExecute(`
    CREATE TABLE IF NOT EXISTS dim_entity (
      entity_code TEXT PRIMARY KEY,
      entity_name TEXT NOT NULL,
      country TEXT NOT NULL,
      region TEXT NOT NULL,
      cluster TEXT NOT NULL
    )
  `);

  await dbExecute(`
    CREATE TABLE IF NOT EXISTS dim_product (
      sku TEXT PRIMARY KEY,
      sku_description TEXT NOT NULL,
      franchise TEXT NOT NULL,
      business_unit TEXT NOT NULL,
      segment TEXT NOT NULL,
      subsegment1 TEXT,
      subsegment2 TEXT,
      brand_family TEXT NOT NULL,
      product TEXT NOT NULL,
      subproduct1 TEXT,
      subproduct2 TEXT,
      subproduct3 TEXT
    )
  `);

  await dbExecute(`
    CREATE TABLE IF NOT EXISTS fact_sales (
      sales_id INTEGER PRIMARY KEY AUTOINCREMENT,
      date_key INTEGER NOT NULL REFERENCES dim_date(clndr_dt_key) ON DELETE CASCADE,
      entity_code TEXT NOT NULL REFERENCES dim_entity(entity_code) ON DELETE CASCADE,
      sku TEXT NOT NULL REFERENCES dim_product(sku) ON DELETE CASCADE,
      quantity INTEGER NOT NULL CHECK (quantity >= 0),
      sales_amount REAL NOT NULL CHECK (sales_amount >= 0),
      cost_amount REAL NOT NULL CHECK (cost_amount >= 0),
      margin_amount REAL NOT NULL
    )
  `);

  // Indexes
  await dbExecute(`CREATE INDEX IF NOT EXISTS idx_dim_date_fiscl_yr ON dim_date(fiscl_yr_num)`);
  await dbExecute(`CREATE INDEX IF NOT EXISTS idx_dim_entity_region ON dim_entity(region)`);
  await dbExecute(`CREATE INDEX IF NOT EXISTS idx_dim_entity_country ON dim_entity(country)`);
  await dbExecute(`CREATE INDEX IF NOT EXISTS idx_dim_product_franchise ON dim_product(franchise)`);
  await dbExecute(`CREATE INDEX IF NOT EXISTS idx_dim_product_brand ON dim_product(brand_family)`);
  
  await dbExecute(`CREATE INDEX IF NOT EXISTS idx_fact_sales_date_key ON fact_sales(date_key)`);
  await dbExecute(`CREATE INDEX IF NOT EXISTS idx_fact_sales_entity ON fact_sales(entity_code)`);
  await dbExecute(`CREATE INDEX IF NOT EXISTS idx_fact_sales_sku ON fact_sales(sku)`);
  await dbExecute(`CREATE INDEX IF NOT EXISTS idx_fact_sales_composite ON fact_sales(date_key, entity_code, sku)`);

  console.log('SQLite schema setup completed.');
}
