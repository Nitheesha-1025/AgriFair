import pg from 'pg';
import initSqlJs, { Database } from 'sql.js';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { INITIAL_MANDI_PRICES, INITIAL_FARMER_LISTINGS, INITIAL_BUYER_ORDERS } from '../data/mockData.js';
import { MandiPriceItem, FarmerListing, BuyerOrder, PredictionResponse } from '../types.js';

const { Pool } = pg;

// Supabase PostgreSQL Credentials
const SUPABASE_CONFIG = {
  host: process.env.DB_HOST || 'db.brcpkoyafiuwssxnobck.supabase.co',
  database: process.env.DB_NAME || 'postgres',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'qqFWRTQBHBBXFNn2',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  ssl: { rejectUnauthorized: false }, // Required for Supabase direct SSL connection
  connectionTimeoutMillis: 5000,
};

let pgPool: pg.Pool | null = null;
let isPgConnected = false;
let dbCheckDone = false;

// Fallback SQLite Database Instance
const DB_FILE_PATH = path.join(os.tmpdir(), 'agrifair.db');
let sqliteDbInstance: Database | null = null;

async function getPgPool(): Promise<pg.Pool | null> {
  if (dbCheckDone && isPgConnected && pgPool) {
    return pgPool;
  }

  if (!pgPool) {
    pgPool = new Pool(SUPABASE_CONFIG);
    pgPool.on('error', (err) => {
      console.error('Unexpected error on idle Supabase PostgreSQL client', err);
      isPgConnected = false;
    });
  }

  if (!dbCheckDone) {
    try {
      const client = await pgPool.connect();
      console.log('✅ Connected to Supabase PostgreSQL Database:', SUPABASE_CONFIG.host);
      isPgConnected = true;
      dbCheckDone = true;
      client.release();
      await initPgSchemaAndSeed(pgPool);
      return pgPool;
    } catch (err: any) {
      console.warn('⚠️ Supabase PostgreSQL connection attempt failed/timed out, falling back to SQLite:', err.message);
      isPgConnected = false;
      dbCheckDone = true;
      return null;
    }
  }

  return isPgConnected ? pgPool : null;
}

export async function getDbStatus() {
  await getPgPool();
  return {
    isSupabase: isPgConnected,
    type: isPgConnected ? 'Supabase PostgreSQL' : 'SQLite (Local Fallback)',
    host: SUPABASE_CONFIG.host,
    database: SUPABASE_CONFIG.database,
    user: SUPABASE_CONFIG.user,
    port: SUPABASE_CONFIG.port,
  };
}

// Initialize Supabase PostgreSQL Tables & Seed Initial Data
async function initPgSchemaAndSeed(pool: pg.Pool) {
  try {
    // 1. Mandi Prices Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS mandi_prices (
        id TEXT PRIMARY KEY,
        state TEXT,
        district TEXT,
        market TEXT,
        commodity TEXT,
        variety TEXT,
        grade TEXT,
        min_price NUMERIC,
        max_price NUMERIC,
        modal_price NUMERIC,
        arrival_date TEXT,
        daily_change_percentage NUMERIC,
        history_json TEXT
      );
    `);

    // 2. Predictions Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS predictions (
        id SERIAL PRIMARY KEY,
        commodity TEXT,
        variety TEXT,
        state TEXT,
        district TEXT,
        market TEXT,
        grade TEXT,
        arrival_date TEXT,
        predicted_price NUMERIC,
        prev_day_price NUMERIC,
        ma7 NUMERIC,
        ma30 NUMERIC,
        trend NUMERIC,
        recommendation TEXT,
        confidence_score NUMERIC,
        price_range_min NUMERIC,
        price_range_max NUMERIC,
        factors_json TEXT,
        created_at TEXT
      );
    `);

    // 3. Farmer Listings Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS farmer_listings (
        id TEXT PRIMARY KEY,
        farmer_name TEXT,
        farmer_phone TEXT,
        state TEXT,
        district TEXT,
        village_or_market TEXT,
        commodity TEXT,
        variety TEXT,
        grade TEXT,
        quantity_quintals NUMERIC,
        asking_price_per_quintal NUMERIC,
        harvest_date TEXT,
        description TEXT,
        status TEXT,
        created_at TEXT
      );
    `);

    // 4. Buyer Orders Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS buyer_orders (
        id TEXT PRIMARY KEY,
        listing_id TEXT,
        commodity_name TEXT,
        buyer_name TEXT,
        buyer_phone TEXT,
        requested_quantity_quintals NUMERIC,
        offered_price_per_quintal NUMERIC,
        status TEXT,
        created_at TEXT
      );
    `);

    // Check if Mandi Prices table is empty and seed
    const checkRes = await pool.query('SELECT COUNT(*) FROM mandi_prices');
    if (parseInt(checkRes.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding initial market prices into Supabase PostgreSQL...');
      for (const item of INITIAL_MANDI_PRICES) {
        await pool.query(
          `INSERT INTO mandi_prices (id, state, district, market, commodity, variety, grade, min_price, max_price, modal_price, arrival_date, daily_change_percentage, history_json)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
           ON CONFLICT (id) DO NOTHING`,
          [
            item.id,
            item.state,
            item.district,
            item.market,
            item.commodity,
            item.variety,
            item.grade,
            item.minPrice,
            item.maxPrice,
            item.modalPrice,
            item.arrivalDate,
            item.dailyChangePercentage,
            JSON.stringify(item.history30Days),
          ]
        );
      }

      for (const fl of INITIAL_FARMER_LISTINGS) {
        await pool.query(
          `INSERT INTO farmer_listings (id, farmer_name, farmer_phone, state, district, village_or_market, commodity, variety, grade, quantity_quintals, asking_price_per_quintal, harvest_date, description, status, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
           ON CONFLICT (id) DO NOTHING`,
          [
            fl.id,
            fl.farmerName,
            fl.farmerPhone,
            fl.location.state,
            fl.location.district,
            fl.location.villageOrMarket,
            fl.commodity,
            fl.variety,
            fl.grade,
            fl.quantityQuintals,
            fl.askingPricePerQuintal,
            fl.harvestDate,
            fl.description,
            fl.status,
            fl.createdAt,
          ]
        );
      }

      for (const bo of INITIAL_BUYER_ORDERS) {
        await pool.query(
          `INSERT INTO buyer_orders (id, listing_id, commodity_name, buyer_name, buyer_phone, requested_quantity_quintals, offered_price_per_quintal, status, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (id) DO NOTHING`,
          [
            bo.id,
            bo.listingId,
            bo.commodityName,
            bo.buyerName,
            bo.buyerPhone,
            bo.requestedQuantityQuintals,
            bo.offeredPricePerQuintal,
            bo.status,
            bo.createdAt,
          ]
        );
      }
      console.log('✅ Supabase PostgreSQL seeding complete.');
    }
  } catch (err) {
    console.error('Error initializing Supabase PostgreSQL schema:', err);
  }
}

// Fallback SQLite Initialization
export async function getSqliteDatabase(): Promise<Database> {
  if (sqliteDbInstance) return sqliteDbInstance;

  const SQL = await initSqlJs();

  if (fs.existsSync(DB_FILE_PATH)) {
    const filebuffer = fs.readFileSync(DB_FILE_PATH);
    sqliteDbInstance = new SQL.Database(filebuffer);
  } else {
    sqliteDbInstance = new SQL.Database();
    initSqliteSchemaAndSeed(sqliteDbInstance);
    saveSqliteDatabase();
  }

  return sqliteDbInstance;
}

export function saveSqliteDatabase() {
  if (!sqliteDbInstance) return;
  const data = sqliteDbInstance.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_FILE_PATH, buffer);
}

function initSqliteSchemaAndSeed(db: Database) {
  db.run(`
    CREATE TABLE IF NOT EXISTS mandi_prices (
      id TEXT PRIMARY KEY, state TEXT, district TEXT, market TEXT, commodity TEXT, variety TEXT, grade TEXT, min_price REAL, max_price REAL, modal_price REAL, arrival_date TEXT, daily_change_percentage REAL, history_json TEXT
    );
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS predictions (
      id INTEGER PRIMARY KEY AUTOINCREMENT, commodity TEXT, variety TEXT, state TEXT, district TEXT, market TEXT, grade TEXT, arrival_date TEXT, predicted_price REAL, prev_day_price REAL, ma7 REAL, ma30 REAL, trend REAL, recommendation TEXT, confidence_score REAL, price_range_min REAL, price_range_max REAL, factors_json TEXT, created_at TEXT
    );
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS farmer_listings (
      id TEXT PRIMARY KEY, farmer_name TEXT, farmer_phone TEXT, state TEXT, district TEXT, village_or_market TEXT, commodity TEXT, variety TEXT, grade TEXT, quantity_quintals REAL, asking_price_per_quintal REAL, harvest_date TEXT, description TEXT, status TEXT, created_at TEXT
    );
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS buyer_orders (
      id TEXT PRIMARY KEY, listing_id TEXT, commodity_name TEXT, buyer_name TEXT, buyer_phone TEXT, requested_quantity_quintals REAL, offered_price_per_quintal REAL, status TEXT, created_at TEXT
    );
  `);

  for (const item of INITIAL_MANDI_PRICES) {
    db.run(`INSERT INTO mandi_prices VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
      item.id, item.state, item.district, item.market, item.commodity, item.variety, item.grade, item.minPrice, item.maxPrice, item.modalPrice, item.arrivalDate, item.dailyChangePercentage, JSON.stringify(item.history30Days),
    ]);
  }
  for (const fl of INITIAL_FARMER_LISTINGS) {
    db.run(`INSERT INTO farmer_listings VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
      fl.id, fl.farmerName, fl.farmerPhone, fl.location.state, fl.location.district, fl.location.villageOrMarket, fl.commodity, fl.variety, fl.grade, fl.quantityQuintals, fl.askingPricePerQuintal, fl.harvestDate, fl.description, fl.status, fl.createdAt,
    ]);
  }
  for (const bo of INITIAL_BUYER_ORDERS) {
    db.run(`INSERT INTO buyer_orders VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
      bo.id, bo.listingId, bo.commodityName, bo.buyerName, bo.buyerPhone, bo.requestedQuantityQuintals, bo.offeredPricePerQuintal, bo.status, bo.createdAt,
    ]);
  }
}

// Database helper functions (Supports Supabase PostgreSQL & SQLite Fallback)

export async function getMandiPricesFromDB(filters: {
  state?: string;
  district?: string;
  market?: string;
  commodity?: string;
}): Promise<MandiPriceItem[]> {
  const pool = await getPgPool();

  if (pool) {
    try {
      let sql = 'SELECT * FROM mandi_prices WHERE 1=1';
      const params: any[] = [];
      let paramIdx = 1;

      if (filters.state && filters.state !== 'All') {
        sql += ` AND LOWER(state) = LOWER($${paramIdx++})`;
        params.push(filters.state);
      }
      if (filters.district && filters.district !== 'All') {
        sql += ` AND LOWER(district) = LOWER($${paramIdx++})`;
        params.push(filters.district);
      }
      if (filters.market && filters.market !== 'All') {
        sql += ` AND LOWER(market) = LOWER($${paramIdx++})`;
        params.push(filters.market);
      }
      if (filters.commodity && filters.commodity !== 'All') {
        sql += ` AND LOWER(commodity) = LOWER($${paramIdx++})`;
        params.push(filters.commodity);
      }

      const res = await pool.query(sql, params);
      return res.rows.map((row) => ({
        id: String(row.id),
        state: String(row.state),
        district: String(row.district),
        market: String(row.market),
        commodity: String(row.commodity),
        variety: String(row.variety),
        grade: row.grade as any,
        minPrice: Number(row.min_price),
        maxPrice: Number(row.max_price),
        modalPrice: Number(row.modal_price),
        arrivalDate: String(row.arrival_date),
        dailyChangePercentage: Number(row.daily_change_percentage),
        history30Days: row.history_json ? JSON.parse(String(row.history_json)) : [],
      }));
    } catch (err) {
      console.error('Error querying Supabase PostgreSQL for mandi prices:', err);
    }
  }

  // SQLite Fallback
  const db = await getSqliteDatabase();
  let sql = 'SELECT * FROM mandi_prices WHERE 1=1';
  const params: any[] = [];

  if (filters.state && filters.state !== 'All') {
    sql += ' AND LOWER(state) = LOWER(?)';
    params.push(filters.state);
  }
  if (filters.district && filters.district !== 'All') {
    sql += ' AND LOWER(district) = LOWER(?)';
    params.push(filters.district);
  }
  if (filters.market && filters.market !== 'All') {
    sql += ' AND LOWER(market) = LOWER(?)';
    params.push(filters.market);
  }
  if (filters.commodity && filters.commodity !== 'All') {
    sql += ' AND LOWER(commodity) = LOWER(?)';
    params.push(filters.commodity);
  }

  const stmt = db.prepare(sql);
  stmt.bind(params);

  const results: MandiPriceItem[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject();
    results.push({
      id: String(row.id),
      state: String(row.state),
      district: String(row.district),
      market: String(row.market),
      commodity: String(row.commodity),
      variety: String(row.variety),
      grade: row.grade as any,
      minPrice: Number(row.min_price),
      maxPrice: Number(row.max_price),
      modalPrice: Number(row.modal_price),
      arrivalDate: String(row.arrival_date),
      dailyChangePercentage: Number(row.daily_change_percentage),
      history30Days: row.history_json ? JSON.parse(String(row.history_json)) : [],
    });
  }
  stmt.free();
  return results;
}

export async function insertPredictionRecord(
  cropData: {
    State: string;
    District: string;
    Market: string;
    Commodity: string;
    Variety: string;
    Grade: string;
    Arrival_Date: string;
  },
  pred: PredictionResponse
) {
  const createdAt = new Date().toISOString();
  const pool = await getPgPool();

  if (pool) {
    try {
      const res = await pool.query(
        `INSERT INTO predictions (
          commodity, variety, state, district, market, grade, arrival_date,
          predicted_price, prev_day_price, ma7, ma30, trend, recommendation,
          confidence_score, price_range_min, price_range_max, factors_json, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
        RETURNING id`,
        [
          cropData.Commodity,
          cropData.Variety,
          cropData.State,
          cropData.District,
          cropData.Market,
          cropData.Grade,
          cropData.Arrival_Date,
          pred.predictedPrice,
          pred.prevDayPrice,
          pred.ma7,
          pred.ma30,
          pred.trend,
          pred.recommendation,
          pred.confidenceScore,
          pred.priceRangeMin,
          pred.priceRangeMax,
          JSON.stringify(pred.factors),
          createdAt,
        ]
      );

      return {
        databaseId: res.rows[0]?.id || Date.now(),
        createdAt,
        dbEngine: 'Supabase PostgreSQL',
      };
    } catch (err) {
      console.error('Error inserting prediction into Supabase PostgreSQL:', err);
    }
  }

  // SQLite Fallback
  const db = await getSqliteDatabase();
  db.run(
    `INSERT INTO predictions (
      commodity, variety, state, district, market, grade, arrival_date,
      predicted_price, prev_day_price, ma7, ma30, trend, recommendation,
      confidence_score, price_range_min, price_range_max, factors_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      cropData.Commodity,
      cropData.Variety,
      cropData.State,
      cropData.District,
      cropData.Market,
      cropData.Grade,
      cropData.Arrival_Date,
      pred.predictedPrice,
      pred.prevDayPrice,
      pred.ma7,
      pred.ma30,
      pred.trend,
      pred.recommendation,
      pred.confidenceScore,
      pred.priceRangeMin,
      pred.priceRangeMax,
      JSON.stringify(pred.factors),
      createdAt,
    ]
  );
  saveSqliteDatabase();

  const res = db.exec('SELECT last_insert_rowid() as id');
  const insertedId = res[0]?.values[0]?.[0] || Date.now();

  return {
    databaseId: insertedId,
    createdAt,
    dbEngine: 'SQLite Fallback',
  };
}

export async function getSavedPredictionsFromDB() {
  const pool = await getPgPool();

  if (pool) {
    try {
      const res = await pool.query('SELECT * FROM predictions ORDER BY id DESC LIMIT 50');
      return res.rows.map((row) => ({
        id: row.id,
        commodity: row.commodity,
        variety: row.variety,
        state: row.state,
        district: row.district,
        market: row.market,
        grade: row.grade,
        arrivalDate: row.arrival_date,
        predictedPrice: Number(row.predicted_price),
        prevDayPrice: Number(row.prev_day_price),
        ma7: Number(row.ma7),
        ma30: Number(row.ma30),
        trend: Number(row.trend),
        recommendation: row.recommendation,
        confidenceScore: Number(row.confidence_score),
        priceRangeMin: Number(row.price_range_min),
        priceRangeMax: Number(row.price_range_max),
        factors: row.factors_json ? JSON.parse(String(row.factors_json)) : {},
        createdAt: row.created_at,
        dbEngine: 'Supabase PostgreSQL',
      }));
    } catch (err) {
      console.error('Error fetching predictions from Supabase PostgreSQL:', err);
    }
  }

  // SQLite Fallback
  const db = await getSqliteDatabase();
  const stmt = db.prepare('SELECT * FROM predictions ORDER BY id DESC LIMIT 50');

  const list: any[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject();
    list.push({
      id: row.id,
      commodity: row.commodity,
      variety: row.variety,
      state: row.state,
      district: row.district,
      market: row.market,
      grade: row.grade,
      arrivalDate: row.arrival_date,
      predictedPrice: row.predicted_price,
      prevDayPrice: row.prev_day_price,
      ma7: row.ma7,
      ma30: row.ma30,
      trend: row.trend,
      recommendation: row.recommendation,
      confidenceScore: row.confidence_score,
      priceRangeMin: row.price_range_min,
      priceRangeMax: row.price_range_max,
      factors: row.factors_json ? JSON.parse(String(row.factors_json)) : {},
      createdAt: row.created_at,
      dbEngine: 'SQLite Fallback',
    });
  }
  stmt.free();
  return list;
}

export async function getFarmerListingsFromDB(): Promise<FarmerListing[]> {
  const pool = await getPgPool();

  if (pool) {
    try {
      const res = await pool.query('SELECT * FROM farmer_listings ORDER BY created_at DESC');
      return res.rows.map((row) => ({
        id: String(row.id),
        farmerName: String(row.farmer_name),
        farmerPhone: String(row.farmer_phone),
        location: {
          state: String(row.state),
          district: String(row.district),
          villageOrMarket: String(row.village_or_market),
        },
        commodity: String(row.commodity),
        variety: String(row.variety),
        grade: String(row.grade),
        quantityQuintals: Number(row.quantity_quintals),
        askingPricePerQuintal: Number(row.asking_price_per_quintal),
        harvestDate: String(row.harvest_date),
        description: String(row.description),
        status: row.status as any,
        createdAt: String(row.created_at),
      }));
    } catch (err) {
      console.error('Error fetching farmer listings from Supabase PostgreSQL:', err);
    }
  }

  // SQLite Fallback
  const db = await getSqliteDatabase();
  const stmt = db.prepare('SELECT * FROM farmer_listings ORDER BY created_at DESC');

  const list: FarmerListing[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject();
    list.push({
      id: String(row.id),
      farmerName: String(row.farmer_name),
      farmerPhone: String(row.farmer_phone),
      location: {
        state: String(row.state),
        district: String(row.district),
        villageOrMarket: String(row.village_or_market),
      },
      commodity: String(row.commodity),
      variety: String(row.variety),
      grade: String(row.grade),
      quantityQuintals: Number(row.quantity_quintals),
      askingPricePerQuintal: Number(row.asking_price_per_quintal),
      harvestDate: String(row.harvest_date),
      description: String(row.description),
      status: row.status as any,
      createdAt: String(row.created_at),
    });
  }
  stmt.free();
  return list;
}

export async function insertFarmerListing(listing: FarmerListing) {
  const pool = await getPgPool();

  if (pool) {
    try {
      await pool.query(
        `INSERT INTO farmer_listings (id, farmer_name, farmer_phone, state, district, village_or_market, commodity, variety, grade, quantity_quintals, asking_price_per_quintal, harvest_date, description, status, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
        [
          listing.id,
          listing.farmerName,
          listing.farmerPhone,
          listing.location.state,
          listing.location.district,
          listing.location.villageOrMarket,
          listing.commodity,
          listing.variety,
          listing.grade,
          listing.quantityQuintals,
          listing.askingPricePerQuintal,
          listing.harvestDate,
          listing.description,
          listing.status,
          listing.createdAt,
        ]
      );
      return;
    } catch (err) {
      console.error('Error inserting farmer listing into Supabase PostgreSQL:', err);
    }
  }

  // SQLite Fallback
  const db = await getSqliteDatabase();
  db.run(
    `INSERT INTO farmer_listings VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      listing.id,
      listing.farmerName,
      listing.farmerPhone,
      listing.location.state,
      listing.location.district,
      listing.location.villageOrMarket,
      listing.commodity,
      listing.variety,
      listing.grade,
      listing.quantityQuintals,
      listing.askingPricePerQuintal,
      listing.harvestDate,
      listing.description,
      listing.status,
      listing.createdAt,
    ]
  );
  saveSqliteDatabase();
}

export async function getBuyerOrdersFromDB(): Promise<BuyerOrder[]> {
  const pool = await getPgPool();

  if (pool) {
    try {
      const res = await pool.query('SELECT * FROM buyer_orders ORDER BY created_at DESC');
      return res.rows.map((row) => ({
        id: String(row.id),
        listingId: String(row.listing_id),
        commodityName: String(row.commodity_name),
        buyerName: String(row.buyer_name),
        buyerPhone: String(row.buyer_phone),
        requestedQuantityQuintals: Number(row.requested_quantity_quintals),
        offeredPricePerQuintal: Number(row.offered_price_per_quintal),
        status: row.status as any,
        createdAt: String(row.created_at),
      }));
    } catch (err) {
      console.error('Error fetching buyer orders from Supabase PostgreSQL:', err);
    }
  }

  // SQLite Fallback
  const db = await getSqliteDatabase();
  const stmt = db.prepare('SELECT * FROM buyer_orders ORDER BY created_at DESC');

  const list: BuyerOrder[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject();
    list.push({
      id: String(row.id),
      listingId: String(row.listing_id),
      commodityName: String(row.commodity_name),
      buyerName: String(row.buyer_name),
      buyerPhone: String(row.buyer_phone),
      requestedQuantityQuintals: Number(row.requested_quantity_quintals),
      offeredPricePerQuintal: Number(row.offered_price_per_quintal),
      status: row.status as any,
      createdAt: String(row.created_at),
    });
  }
  stmt.free();
  return list;
}

export async function insertBuyerOrder(order: BuyerOrder) {
  const pool = await getPgPool();

  if (pool) {
    try {
      await pool.query(
        `INSERT INTO buyer_orders (id, listing_id, commodity_name, buyer_name, buyer_phone, requested_quantity_quintals, offered_price_per_quintal, status, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          order.id,
          order.listingId,
          order.commodityName,
          order.buyerName,
          order.buyerPhone,
          order.requestedQuantityQuintals,
          order.offeredPricePerQuintal,
          order.status,
          order.createdAt,
        ]
      );
      return;
    } catch (err) {
      console.error('Error inserting buyer order into Supabase PostgreSQL:', err);
    }
  }

  // SQLite Fallback
  const db = await getSqliteDatabase();
  db.run(
    `INSERT INTO buyer_orders VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      order.id,
      order.listingId,
      order.commodityName,
      order.buyerName,
      order.buyerPhone,
      order.requestedQuantityQuintals,
      order.offeredPricePerQuintal,
      order.status,
      order.createdAt,
    ]
  );
  saveSqliteDatabase();
}
