"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path2 = __toESM(require("path"), 1);
var import_vite = require("vite");

// src/services/mlPredictor.ts
function calculateDateFeatures(arrivalDateStr) {
  const date = new Date(arrivalDateStr);
  const isValid = !isNaN(date.getTime());
  const d = isValid ? date : /* @__PURE__ */ new Date();
  const jsDay = d.getDay();
  const pyWeekday = jsDay === 0 ? 6 : jsDay - 1;
  return {
    Year: d.getFullYear(),
    Month: d.getMonth() + 1,
    // 1-12
    Day: d.getDate(),
    Weekday: pyWeekday
  };
}
function calculatePriceFeatures(priceHistory) {
  if (!priceHistory || priceHistory.length === 0) {
    return {
      Prev_Day_Price: 0,
      MA7: 0,
      MA30: 0,
      Trend: 0
    };
  }
  const prevDayPrice = priceHistory[priceHistory.length - 1];
  const last7 = priceHistory.slice(-7);
  const sum7 = last7.reduce((acc, curr) => acc + curr, 0);
  const ma7 = sum7 / last7.length;
  const last30 = priceHistory.slice(-30);
  const sum30 = last30.reduce((acc, curr) => acc + curr, 0);
  const ma30 = sum30 / last30.length;
  const trend = prevDayPrice - ma7;
  return {
    Prev_Day_Price: Number(prevDayPrice.toFixed(2)),
    MA7: Number(ma7.toFixed(2)),
    MA30: Number(ma30.toFixed(2)),
    Trend: Number(trend.toFixed(2))
  };
}
function buildFeatures(cropData, priceHistory) {
  const dateFeatures = calculateDateFeatures(cropData.Arrival_Date);
  const priceFeatures = calculatePriceFeatures(priceHistory);
  return {
    State: cropData.State,
    District: cropData.District,
    Market: cropData.Market,
    Commodity: cropData.Commodity,
    Variety: cropData.Variety,
    Grade: cropData.Grade,
    ...dateFeatures,
    ...priceFeatures
  };
}
var SEASONALITY_FACTORS = {
  Wheat: [1.02, 1.04, 1.01, 0.95, 0.94, 0.96, 0.98, 1, 1.01, 1.03, 1.04, 1.03],
  "Paddy (Dhan)": [0.98, 0.99, 1.01, 1.03, 1.05, 1.04, 1.02, 1, 0.96, 0.93, 0.94, 0.96],
  Cotton: [0.95, 0.96, 0.98, 1.02, 1.05, 1.06, 1.04, 1.02, 0.99, 0.96, 0.94, 0.95],
  Onion: [0.92, 0.9, 0.93, 0.97, 1.02, 1.08, 1.12, 1.15, 1.18, 1.14, 1.05, 0.96],
  Potato: [0.91, 0.9, 0.92, 0.96, 1.01, 1.05, 1.08, 1.1, 1.09, 1.06, 0.99, 0.94],
  Tomato: [1.1, 1.05, 0.98, 0.95, 1.02, 1.15, 1.25, 1.2, 1.1, 1, 0.95, 1.02],
  Maize: [0.97, 0.98, 1, 1.02, 1.04, 1.03, 1.01, 0.99, 0.95, 0.94, 0.96, 0.97],
  Soybean: [0.99, 1.01, 1.03, 1.05, 1.06, 1.04, 1.02, 0.98, 0.94, 0.92, 0.95, 0.97],
  Mustard: [0.93, 0.92, 0.94, 0.98, 1.02, 1.05, 1.06, 1.04, 1.03, 1.01, 0.98, 0.95]
};
function predictCropPrice(request) {
  const { cropData, priceHistory } = request;
  const features = buildFeatures(cropData, priceHistory);
  const prevDayPrice = features.Prev_Day_Price || 3200;
  const ma7 = features.MA7 || prevDayPrice;
  const ma30 = features.MA30 || prevDayPrice;
  const trend = features.Trend || 0;
  const trendPercentage = ma7 > 0 ? trend / ma7 : 0;
  const maRatio = ma30 > 0 ? ma7 / ma30 : 1;
  const crossoverSignal = maRatio - 1;
  const monthIdx = (features.Month - 1) % 12;
  const commodityFactors = SEASONALITY_FACTORS[cropData.Commodity] || [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
  const seasonalMultiplier = commodityFactors[monthIdx];
  let gradeBonus = 0;
  if (cropData.Grade === "Super Grade") gradeBonus = 0.05;
  else if (cropData.Grade === "Grade A" || cropData.Grade === "Superior") gradeBonus = 0.03;
  else if (cropData.Grade === "Medium") gradeBonus = 0.01;
  const combinedAdjustment = trendPercentage * 0.35 + crossoverSignal * 0.4 + (seasonalMultiplier - 1) * 0.25 + gradeBonus;
  let predictedPrice = Math.round(prevDayPrice * (1 + combinedAdjustment));
  if (predictedPrice < 100) predictedPrice = 100;
  let recommendation = "MONITOR";
  let trendDirection = "STABLE";
  const priceDiff = predictedPrice - prevDayPrice;
  const percentChange = priceDiff / prevDayPrice * 100;
  if (percentChange >= 2) {
    recommendation = "HOLD_STOCK";
    trendDirection = "UP";
  } else if (percentChange <= -2) {
    recommendation = "SELL_NOW";
    trendDirection = "DOWN";
  } else {
    recommendation = "MONITOR";
    trendDirection = "STABLE";
  }
  const dataPointsCount = priceHistory.length;
  const confidenceScore = Math.min(96, Math.max(72, 70 + dataPointsCount * 0.8));
  const spread = Math.round(predictedPrice * 0.035);
  const priceRangeMin = predictedPrice - spread;
  const priceRangeMax = predictedPrice + spread;
  const seasonalityImpactDesc = seasonalMultiplier > 1.02 ? `Peak seasonal demand in Month ${features.Month} (+${((seasonalMultiplier - 1) * 100).toFixed(1)}% demand)` : seasonalMultiplier < 0.98 ? `Harvest arrival surge in Month ${features.Month} (${((seasonalMultiplier - 1) * 100).toFixed(1)}% price pressure)` : `Stable off-season market conditions`;
  const movingAvgSignalDesc = ma7 > ma30 ? `Bullish 7-day MA (\u20B9${ma7.toFixed(0)}) > 30-day MA (\u20B9${ma30.toFixed(0)})` : ma7 < ma30 ? `Bearish 7-day MA (\u20B9${ma7.toFixed(0)}) < 30-day MA (\u20B9${ma30.toFixed(0)})` : `Balanced moving average trends`;
  const demandSignalDesc = trend > 0 ? `Recent price momentum is positive (+\u20B9${trend.toFixed(0)} above 7D average)` : trend < 0 ? `Recent price momentum is soft (-\u20B9${Math.abs(trend).toFixed(0)} below 7D average)` : `Steady buyer inquiry levels in ${cropData.Market}`;
  return {
    predictedPrice,
    prevDayPrice,
    ma7,
    ma30,
    trend,
    dateFeatures: {
      Year: features.Year,
      Month: features.Month,
      Day: features.Day,
      Weekday: features.Weekday
    },
    recommendation,
    trendDirection,
    confidenceScore: Math.round(confidenceScore),
    priceRangeMin,
    priceRangeMax,
    factors: {
      seasonalityImpact: seasonalityImpactDesc,
      movingAvgSignal: movingAvgSignalDesc,
      demandSignal: demandSignalDesc
    }
  };
}

// src/db/database.ts
var import_pg = __toESM(require("pg"), 1);
var import_sql = __toESM(require("sql.js"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_path = __toESM(require("path"), 1);
var import_os = __toESM(require("os"), 1);

// src/data/mockData.ts
var INITIAL_MANDI_PRICES = [
  {
    id: "mp-1",
    state: "Punjab",
    district: "Ludhiana",
    market: "Khanna Grain Market",
    commodity: "Wheat",
    variety: "HD-2967",
    grade: "Grade A",
    minPrice: 2280,
    maxPrice: 2450,
    modalPrice: 2380,
    arrivalDate: "2026-08-05",
    dailyChangePercentage: 1.8,
    history30Days: [2250, 2260, 2270, 2280, 2290, 2300, 2310, 2300, 2320, 2330, 2340, 2325, 2335, 2350, 2360, 2355, 2365, 2370, 2380, 2375, 2360, 2370, 2375, 2380, 2385, 2390, 2380, 2375, 2370, 2380]
  },
  {
    id: "mp-2",
    state: "Haryana",
    district: "Karnal",
    market: "Karnal New Grain Market",
    commodity: "Paddy (Dhan)",
    variety: "Basmati 1121",
    grade: "Super Grade",
    minPrice: 3850,
    maxPrice: 4200,
    modalPrice: 4050,
    arrivalDate: "2026-08-05",
    dailyChangePercentage: 2.5,
    history30Days: [3800, 3820, 3850, 3880, 3900, 3920, 3950, 3940, 3960, 3980, 4e3, 3990, 4010, 4020, 4e3, 4020, 4030, 4015, 4030, 4040, 4020, 4030, 4045, 4050, 4040, 4030, 4020, 4035, 4040, 4050]
  },
  {
    id: "mp-3",
    state: "Maharashtra",
    district: "Nashik",
    market: "Lasalgaon Onion Mandi",
    commodity: "Onion",
    variety: "Red Onion",
    grade: "Grade A",
    minPrice: 1800,
    maxPrice: 2250,
    modalPrice: 2100,
    arrivalDate: "2026-08-05",
    dailyChangePercentage: -1.2,
    history30Days: [2300, 2280, 2260, 2250, 2240, 2220, 2200, 2190, 2180, 2170, 2160, 2150, 2140, 2130, 2120, 2130, 2140, 2150, 2140, 2130, 2120, 2110, 2100, 2090, 2100, 2110, 2120, 2110, 2105, 2100]
  },
  {
    id: "mp-4",
    state: "Madhya Pradesh",
    district: "Indore",
    market: "Indore Karond APMC",
    commodity: "Soybean",
    variety: "JS-335",
    grade: "FAQ",
    minPrice: 4400,
    maxPrice: 4750,
    modalPrice: 4620,
    arrivalDate: "2026-08-05",
    dailyChangePercentage: 0.6,
    history30Days: [4500, 4510, 4520, 4530, 4550, 4540, 4560, 4570, 4580, 4590, 4600, 4590, 4600, 4610, 4620, 4615, 4625, 4630, 4620, 4610, 4600, 4605, 4610, 4615, 4620, 4625, 4620, 4615, 4618, 4620]
  },
  {
    id: "mp-5",
    state: "Gujarat",
    district: "Rajkot",
    market: "Gondal Market Yard",
    commodity: "Cotton",
    variety: "Bt Cotton",
    grade: "Super Grade",
    minPrice: 6800,
    maxPrice: 7350,
    modalPrice: 7150,
    arrivalDate: "2026-08-05",
    dailyChangePercentage: 3.1,
    history30Days: [6700, 6720, 6750, 6780, 6800, 6850, 6890, 6920, 6950, 6980, 7e3, 7020, 7050, 7080, 7100, 7090, 7110, 7120, 7100, 7115, 7125, 7130, 7140, 7135, 7140, 7145, 7150, 7140, 7145, 7150]
  },
  {
    id: "mp-6",
    state: "Uttar Pradesh",
    district: "Agra",
    market: "Agra Fruit & Veg Market",
    commodity: "Potato",
    variety: "Kufri Bahar",
    grade: "Medium",
    minPrice: 1450,
    maxPrice: 1720,
    modalPrice: 1600,
    arrivalDate: "2026-08-05",
    dailyChangePercentage: 0.2,
    history30Days: [1550, 1560, 1570, 1560, 1580, 1590, 1600, 1595, 1605, 1610, 1600, 1590, 1595, 1600, 1605, 1610, 1600, 1595, 1600, 1605, 1600, 1595, 1600, 1605, 1600, 1595, 1600, 1602, 1601, 1600]
  }
];
var INITIAL_FARMER_LISTINGS = [
  {
    id: "fl-101",
    farmerName: "Gurpreet Singh",
    farmerPhone: "+91 98765 43210",
    location: {
      state: "Punjab",
      district: "Ludhiana",
      villageOrMarket: "Khanna Near GT Road"
    },
    commodity: "Wheat",
    variety: "HD-2967",
    grade: "Grade A",
    quantityQuintals: 150,
    askingPricePerQuintal: 2420,
    harvestDate: "2026-07-28",
    description: "Freshly harvested dry wheat grain, moisture content < 11%. Direct from farm storage.",
    status: "Available",
    createdAt: "2026-08-01"
  },
  {
    id: "fl-102",
    farmerName: "Ramesh Patel",
    farmerPhone: "+91 98250 11223",
    location: {
      state: "Gujarat",
      district: "Rajkot",
      villageOrMarket: "Gondal Village"
    },
    commodity: "Cotton",
    variety: "Bt Cotton",
    grade: "Super Grade",
    quantityQuintals: 80,
    askingPricePerQuintal: 7200,
    harvestDate: "2026-08-02",
    description: "High staple length clean Bt Cotton bolls, minimal trash content.",
    status: "Available",
    createdAt: "2026-08-03"
  },
  {
    id: "fl-103",
    farmerName: "Baldev Prasad",
    farmerPhone: "+91 94120 88776",
    location: {
      state: "Uttar Pradesh",
      district: "Agra",
      villageOrMarket: "Achhnera Block"
    },
    commodity: "Potato",
    variety: "Kufri Bahar",
    grade: "Grade A",
    quantityQuintals: 300,
    askingPricePerQuintal: 1650,
    harvestDate: "2026-08-01",
    description: "Cold storage premium size potatoes suitable for chips and processing.",
    status: "Available",
    createdAt: "2026-08-04"
  },
  {
    id: "fl-104",
    farmerName: "Santosh Pawar",
    farmerPhone: "+91 97654 33211",
    location: {
      state: "Maharashtra",
      district: "Nashik",
      villageOrMarket: "Lasalgaon Farm"
    },
    commodity: "Onion",
    variety: "Red Onion",
    grade: "Superior",
    quantityQuintals: 120,
    askingPricePerQuintal: 2150,
    harvestDate: "2026-08-03",
    description: "Deep red medium-large onions, well cured and ready for long transport.",
    status: "Available",
    createdAt: "2026-08-05"
  }
];
var INITIAL_BUYER_ORDERS = [
  {
    id: "bo-201",
    listingId: "fl-101",
    commodityName: "Wheat (HD-2967)",
    buyerName: "AgroProcure Traders Pvt Ltd",
    buyerPhone: "+91 91234 56789",
    requestedQuantityQuintals: 100,
    offeredPricePerQuintal: 2400,
    status: "Pending",
    createdAt: "2026-08-04"
  }
];

// src/db/database.ts
var { Pool } = import_pg.default;
var SUPABASE_CONFIG = {
  host: process.env.DB_HOST || "db.brcpkoyafiuwssxnobck.supabase.co",
  database: process.env.DB_NAME || "postgres",
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "qqFWRTQBHBBXFNn2",
  port: parseInt(process.env.DB_PORT || "5432", 10),
  ssl: { rejectUnauthorized: false },
  // Required for Supabase direct SSL connection
  connectionTimeoutMillis: 5e3
};
var pgPool = null;
var isPgConnected = false;
var dbCheckDone = false;
var DB_FILE_PATH = import_path.default.join(import_os.default.tmpdir(), "agrifair.db");
var sqliteDbInstance = null;
async function getPgPool() {
  if (dbCheckDone && isPgConnected && pgPool) {
    return pgPool;
  }
  if (!pgPool) {
    pgPool = new Pool(SUPABASE_CONFIG);
    pgPool.on("error", (err) => {
      console.error("Unexpected error on idle Supabase PostgreSQL client", err);
      isPgConnected = false;
    });
  }
  if (!dbCheckDone) {
    try {
      const client = await pgPool.connect();
      console.log("\u2705 Connected to Supabase PostgreSQL Database:", SUPABASE_CONFIG.host);
      isPgConnected = true;
      dbCheckDone = true;
      client.release();
      await initPgSchemaAndSeed(pgPool);
      return pgPool;
    } catch (err) {
      console.warn("\u26A0\uFE0F Supabase PostgreSQL connection attempt failed/timed out, falling back to SQLite:", err.message);
      isPgConnected = false;
      dbCheckDone = true;
      return null;
    }
  }
  return isPgConnected ? pgPool : null;
}
async function getDbStatus() {
  await getPgPool();
  return {
    isSupabase: isPgConnected,
    type: isPgConnected ? "Supabase PostgreSQL" : "SQLite (Local Fallback)",
    host: SUPABASE_CONFIG.host,
    database: SUPABASE_CONFIG.database,
    user: SUPABASE_CONFIG.user,
    port: SUPABASE_CONFIG.port
  };
}
async function initPgSchemaAndSeed(pool) {
  try {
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
    const checkRes = await pool.query("SELECT COUNT(*) FROM mandi_prices");
    if (parseInt(checkRes.rows[0].count, 10) === 0) {
      console.log("\u{1F331} Seeding initial market prices into Supabase PostgreSQL...");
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
            JSON.stringify(item.history30Days)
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
            fl.createdAt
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
            bo.createdAt
          ]
        );
      }
      console.log("\u2705 Supabase PostgreSQL seeding complete.");
    }
  } catch (err) {
    console.error("Error initializing Supabase PostgreSQL schema:", err);
  }
}
async function getSqliteDatabase() {
  if (sqliteDbInstance) return sqliteDbInstance;
  const SQL = await (0, import_sql.default)();
  if (import_fs.default.existsSync(DB_FILE_PATH)) {
    const filebuffer = import_fs.default.readFileSync(DB_FILE_PATH);
    sqliteDbInstance = new SQL.Database(filebuffer);
  } else {
    sqliteDbInstance = new SQL.Database();
    initSqliteSchemaAndSeed(sqliteDbInstance);
    saveSqliteDatabase();
  }
  return sqliteDbInstance;
}
function saveSqliteDatabase() {
  if (!sqliteDbInstance) return;
  const data = sqliteDbInstance.export();
  const buffer = Buffer.from(data);
  import_fs.default.writeFileSync(DB_FILE_PATH, buffer);
}
function initSqliteSchemaAndSeed(db) {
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
      JSON.stringify(item.history30Days)
    ]);
  }
  for (const fl of INITIAL_FARMER_LISTINGS) {
    db.run(`INSERT INTO farmer_listings VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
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
      fl.createdAt
    ]);
  }
  for (const bo of INITIAL_BUYER_ORDERS) {
    db.run(`INSERT INTO buyer_orders VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
      bo.id,
      bo.listingId,
      bo.commodityName,
      bo.buyerName,
      bo.buyerPhone,
      bo.requestedQuantityQuintals,
      bo.offeredPricePerQuintal,
      bo.status,
      bo.createdAt
    ]);
  }
}
async function getMandiPricesFromDB(filters) {
  const pool = await getPgPool();
  if (pool) {
    try {
      let sql2 = "SELECT * FROM mandi_prices WHERE 1=1";
      const params2 = [];
      let paramIdx = 1;
      if (filters.state && filters.state !== "All") {
        sql2 += ` AND LOWER(state) = LOWER($${paramIdx++})`;
        params2.push(filters.state);
      }
      if (filters.district && filters.district !== "All") {
        sql2 += ` AND LOWER(district) = LOWER($${paramIdx++})`;
        params2.push(filters.district);
      }
      if (filters.market && filters.market !== "All") {
        sql2 += ` AND LOWER(market) = LOWER($${paramIdx++})`;
        params2.push(filters.market);
      }
      if (filters.commodity && filters.commodity !== "All") {
        sql2 += ` AND LOWER(commodity) = LOWER($${paramIdx++})`;
        params2.push(filters.commodity);
      }
      const res = await pool.query(sql2, params2);
      return res.rows.map((row) => ({
        id: String(row.id),
        state: String(row.state),
        district: String(row.district),
        market: String(row.market),
        commodity: String(row.commodity),
        variety: String(row.variety),
        grade: row.grade,
        minPrice: Number(row.min_price),
        maxPrice: Number(row.max_price),
        modalPrice: Number(row.modal_price),
        arrivalDate: String(row.arrival_date),
        dailyChangePercentage: Number(row.daily_change_percentage),
        history30Days: row.history_json ? JSON.parse(String(row.history_json)) : []
      }));
    } catch (err) {
      console.error("Error querying Supabase PostgreSQL for mandi prices:", err);
    }
  }
  const db = await getSqliteDatabase();
  let sql = "SELECT * FROM mandi_prices WHERE 1=1";
  const params = [];
  if (filters.state && filters.state !== "All") {
    sql += " AND LOWER(state) = LOWER(?)";
    params.push(filters.state);
  }
  if (filters.district && filters.district !== "All") {
    sql += " AND LOWER(district) = LOWER(?)";
    params.push(filters.district);
  }
  if (filters.market && filters.market !== "All") {
    sql += " AND LOWER(market) = LOWER(?)";
    params.push(filters.market);
  }
  if (filters.commodity && filters.commodity !== "All") {
    sql += " AND LOWER(commodity) = LOWER(?)";
    params.push(filters.commodity);
  }
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const results = [];
  while (stmt.step()) {
    const row = stmt.getAsObject();
    results.push({
      id: String(row.id),
      state: String(row.state),
      district: String(row.district),
      market: String(row.market),
      commodity: String(row.commodity),
      variety: String(row.variety),
      grade: row.grade,
      minPrice: Number(row.min_price),
      maxPrice: Number(row.max_price),
      modalPrice: Number(row.modal_price),
      arrivalDate: String(row.arrival_date),
      dailyChangePercentage: Number(row.daily_change_percentage),
      history30Days: row.history_json ? JSON.parse(String(row.history_json)) : []
    });
  }
  stmt.free();
  return results;
}
async function insertPredictionRecord(cropData, pred) {
  const createdAt = (/* @__PURE__ */ new Date()).toISOString();
  const pool = await getPgPool();
  if (pool) {
    try {
      const res2 = await pool.query(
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
          createdAt
        ]
      );
      return {
        databaseId: res2.rows[0]?.id || Date.now(),
        createdAt,
        dbEngine: "Supabase PostgreSQL"
      };
    } catch (err) {
      console.error("Error inserting prediction into Supabase PostgreSQL:", err);
    }
  }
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
      createdAt
    ]
  );
  saveSqliteDatabase();
  const res = db.exec("SELECT last_insert_rowid() as id");
  const insertedId = res[0]?.values[0]?.[0] || Date.now();
  return {
    databaseId: insertedId,
    createdAt,
    dbEngine: "SQLite Fallback"
  };
}
async function getSavedPredictionsFromDB() {
  const pool = await getPgPool();
  if (pool) {
    try {
      const res = await pool.query("SELECT * FROM predictions ORDER BY id DESC LIMIT 50");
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
        dbEngine: "Supabase PostgreSQL"
      }));
    } catch (err) {
      console.error("Error fetching predictions from Supabase PostgreSQL:", err);
    }
  }
  const db = await getSqliteDatabase();
  const stmt = db.prepare("SELECT * FROM predictions ORDER BY id DESC LIMIT 50");
  const list = [];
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
      dbEngine: "SQLite Fallback"
    });
  }
  stmt.free();
  return list;
}
async function getFarmerListingsFromDB() {
  const pool = await getPgPool();
  if (pool) {
    try {
      const res = await pool.query("SELECT * FROM farmer_listings ORDER BY created_at DESC");
      return res.rows.map((row) => ({
        id: String(row.id),
        farmerName: String(row.farmer_name),
        farmerPhone: String(row.farmer_phone),
        location: {
          state: String(row.state),
          district: String(row.district),
          villageOrMarket: String(row.village_or_market)
        },
        commodity: String(row.commodity),
        variety: String(row.variety),
        grade: String(row.grade),
        quantityQuintals: Number(row.quantity_quintals),
        askingPricePerQuintal: Number(row.asking_price_per_quintal),
        harvestDate: String(row.harvest_date),
        description: String(row.description),
        status: row.status,
        createdAt: String(row.created_at)
      }));
    } catch (err) {
      console.error("Error fetching farmer listings from Supabase PostgreSQL:", err);
    }
  }
  const db = await getSqliteDatabase();
  const stmt = db.prepare("SELECT * FROM farmer_listings ORDER BY created_at DESC");
  const list = [];
  while (stmt.step()) {
    const row = stmt.getAsObject();
    list.push({
      id: String(row.id),
      farmerName: String(row.farmer_name),
      farmerPhone: String(row.farmer_phone),
      location: {
        state: String(row.state),
        district: String(row.district),
        villageOrMarket: String(row.village_or_market)
      },
      commodity: String(row.commodity),
      variety: String(row.variety),
      grade: String(row.grade),
      quantityQuintals: Number(row.quantity_quintals),
      askingPricePerQuintal: Number(row.asking_price_per_quintal),
      harvestDate: String(row.harvest_date),
      description: String(row.description),
      status: row.status,
      createdAt: String(row.created_at)
    });
  }
  stmt.free();
  return list;
}
async function insertFarmerListing(listing) {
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
          listing.createdAt
        ]
      );
      return;
    } catch (err) {
      console.error("Error inserting farmer listing into Supabase PostgreSQL:", err);
    }
  }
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
      listing.createdAt
    ]
  );
  saveSqliteDatabase();
}
async function getBuyerOrdersFromDB() {
  const pool = await getPgPool();
  if (pool) {
    try {
      const res = await pool.query("SELECT * FROM buyer_orders ORDER BY created_at DESC");
      return res.rows.map((row) => ({
        id: String(row.id),
        listingId: String(row.listing_id),
        commodityName: String(row.commodity_name),
        buyerName: String(row.buyer_name),
        buyerPhone: String(row.buyer_phone),
        requestedQuantityQuintals: Number(row.requested_quantity_quintals),
        offeredPricePerQuintal: Number(row.offered_price_per_quintal),
        status: row.status,
        createdAt: String(row.created_at)
      }));
    } catch (err) {
      console.error("Error fetching buyer orders from Supabase PostgreSQL:", err);
    }
  }
  const db = await getSqliteDatabase();
  const stmt = db.prepare("SELECT * FROM buyer_orders ORDER BY created_at DESC");
  const list = [];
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
      status: row.status,
      createdAt: String(row.created_at)
    });
  }
  stmt.free();
  return list;
}
async function insertBuyerOrder(order) {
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
          order.createdAt
        ]
      );
      return;
    } catch (err) {
      console.error("Error inserting buyer order into Supabase PostgreSQL:", err);
    }
  }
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
      order.createdAt
    ]
  );
  saveSqliteDatabase();
}

// server.ts
async function startServer() {
  const app = (0, import_express.default)();
  const PORT = 3e3;
  app.use(import_express.default.json());
  app.get("/api/health", async (req, res) => {
    const status = await getDbStatus();
    res.json({
      status: "ok",
      database: status,
      app: "AgriFair",
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
  app.get("/api/db-status", async (req, res) => {
    try {
      const dbInfo = await getDbStatus();
      res.json(dbInfo);
    } catch (err) {
      res.status(500).json({ error: "Failed to retrieve database status" });
    }
  });
  app.get("/api/mandi-prices", async (req, res) => {
    try {
      const { state, district, market, commodity } = req.query;
      const filtered = await getMandiPricesFromDB({
        state,
        district,
        market,
        commodity
      });
      res.json({
        count: filtered.length,
        data: filtered
      });
    } catch (err) {
      console.error("Error fetching mandi prices from DB:", err);
      res.status(500).json({ error: "Failed to query database for mandi prices" });
    }
  });
  app.post("/api/predict-price", async (req, res) => {
    try {
      const payload = req.body;
      if (!payload || !payload.cropData) {
        return res.status(400).json({ error: "Missing cropData in request body" });
      }
      let priceHistory = payload.priceHistory;
      if (!priceHistory || priceHistory.length === 0) {
        const dbPrices = await getMandiPricesFromDB({ commodity: payload.cropData.Commodity });
        if (dbPrices.length > 0 && dbPrices[0].history30Days) {
          priceHistory = dbPrices[0].history30Days;
        } else {
          priceHistory = [2250, 2280, 2300, 2320, 2350, 2370, 2380];
        }
      }
      const prediction = predictCropPrice({
        cropData: payload.cropData,
        priceHistory
      });
      const dbResult = await insertPredictionRecord(payload.cropData, prediction);
      res.json({
        ...prediction,
        databaseId: dbResult.databaseId,
        createdAt: dbResult.createdAt,
        savedInDB: true
      });
    } catch (err) {
      console.error("Error running ML prediction or saving to DB:", err);
      res.status(500).json({ error: err.message || "Failed to execute ML model or write to database" });
    }
  });
  app.get("/api/saved-predictions", async (req, res) => {
    try {
      const list = await getSavedPredictionsFromDB();
      res.json({
        count: list.length,
        data: list
      });
    } catch (err) {
      console.error("Error fetching saved predictions:", err);
      res.status(500).json({ error: "Failed to load saved predictions from database" });
    }
  });
  app.get("/api/farmer-listings", async (req, res) => {
    try {
      const listings = await getFarmerListingsFromDB();
      res.json({
        count: listings.length,
        data: listings
      });
    } catch (err) {
      console.error("Error fetching farmer listings:", err);
      res.status(500).json({ error: "Failed to fetch farmer listings" });
    }
  });
  app.post("/api/farmer-listings", async (req, res) => {
    try {
      const body = req.body;
      const newListing = {
        id: `fl-${Date.now()}`,
        farmerName: body.farmerName || "Anonymous Farmer",
        farmerPhone: body.farmerPhone || "",
        location: body.location || { state: "Punjab", district: "Ludhiana", villageOrMarket: "Local Market" },
        commodity: body.commodity || "Wheat",
        variety: body.variety || "Standard",
        grade: body.grade || "Grade A",
        quantityQuintals: Number(body.quantityQuintals) || 10,
        askingPricePerQuintal: Number(body.askingPricePerQuintal) || 2e3,
        harvestDate: body.harvestDate || (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
        description: body.description || "",
        status: "Available",
        createdAt: (/* @__PURE__ */ new Date()).toISOString().split("T")[0]
      };
      await insertFarmerListing(newListing);
      res.status(201).json({ message: "Listing saved to database successfully", listing: newListing });
    } catch (err) {
      console.error("Error saving farmer listing:", err);
      res.status(500).json({ error: "Failed to create listing in database" });
    }
  });
  app.get("/api/buyer-orders", async (req, res) => {
    try {
      const orders = await getBuyerOrdersFromDB();
      res.json({
        count: orders.length,
        data: orders
      });
    } catch (err) {
      console.error("Error fetching buyer orders:", err);
      res.status(500).json({ error: "Failed to fetch buyer orders" });
    }
  });
  app.post("/api/buyer-orders", async (req, res) => {
    try {
      const body = req.body;
      const newOrder = {
        id: `bo-${Date.now()}`,
        listingId: body.listingId || "",
        commodityName: body.commodityName || "Commodity Produce",
        buyerName: body.buyerName || "Interested Buyer",
        buyerPhone: body.buyerPhone || "",
        requestedQuantityQuintals: Number(body.requestedQuantityQuintals) || 10,
        offeredPricePerQuintal: Number(body.offeredPricePerQuintal) || 2e3,
        status: "Pending",
        createdAt: (/* @__PURE__ */ new Date()).toISOString().split("T")[0]
      };
      await insertBuyerOrder(newOrder);
      res.status(201).json({ message: "Buyer order saved to database successfully", order: newOrder });
    } catch (err) {
      console.error("Error saving buyer order:", err);
      res.status(500).json({ error: "Failed to create buyer order in database" });
    }
  });
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path2.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path2.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`\u{1F33E} AgriFair server running on http://0.0.0.0:${PORT} with SQLite DB`);
  });
}
startServer();
//# sourceMappingURL=server.cjs.map
