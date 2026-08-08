import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { predictCropPrice } from './src/services/mlPredictor.js';
import { FarmerListing, BuyerOrder, PredictionRequest } from './src/types.js';
import {
  getMandiPricesFromDB,
  insertPredictionRecord,
  getSavedPredictionsFromDB,
  getFarmerListingsFromDB,
  insertFarmerListing,
  getBuyerOrdersFromDB,
  insertBuyerOrder,
  getDbStatus,
} from './src/db/database.js';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // 1. Health check endpoint
  app.get('/api/health', async (req, res) => {
    const status = await getDbStatus();
    res.json({
      status: 'ok',
      database: status,
      app: 'AgriFair',
      timestamp: new Date().toISOString()
    });
  });

  // Database Connection Status Endpoint
  app.get('/api/db-status', async (req, res) => {
    try {
      const dbInfo = await getDbStatus();
      res.json(dbInfo);
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to retrieve database status' });
    }
  });

  // 2. Mandi Prices API (Fetched directly from SQLite DB)
  app.get('/api/mandi-prices', async (req, res) => {
    try {
      const { state, district, market, commodity } = req.query;
      const filtered = await getMandiPricesFromDB({
        state: state as string,
        district: district as string,
        market: market as string,
        commodity: commodity as string,
      });

      res.json({
        count: filtered.length,
        data: filtered
      });
    } catch (err: any) {
      console.error('Error fetching mandi prices from DB:', err);
      res.status(500).json({ error: 'Failed to query database for mandi prices' });
    }
  });

  // 3. Crop Price ML Prediction API
  // Takes request, queries DB for latest market history if available, executes ML model, AND saves prediction to DB!
  app.post('/api/predict-price', async (req, res) => {
    try {
      const payload = req.body as PredictionRequest;

      if (!payload || !payload.cropData) {
        return res.status(400).json({ error: 'Missing cropData in request body' });
      }

      // Check if price history was provided, or pull from SQLite database for this commodity
      let priceHistory = payload.priceHistory;
      if (!priceHistory || priceHistory.length === 0) {
        const dbPrices = await getMandiPricesFromDB({ commodity: payload.cropData.Commodity });
        if (dbPrices.length > 0 && dbPrices[0].history30Days) {
          priceHistory = dbPrices[0].history30Days;
        } else {
          priceHistory = [2250, 2280, 2300, 2320, 2350, 2370, 2380];
        }
      }

      // 1. Run Machine Learning Model Prediction
      const prediction = predictCropPrice({
        cropData: payload.cropData,
        priceHistory,
      });

      // 2. Automatically store newly calculated prediction in the Database at this exact moment!
      const dbResult = await insertPredictionRecord(payload.cropData, prediction);

      res.json({
        ...prediction,
        databaseId: dbResult.databaseId,
        createdAt: dbResult.createdAt,
        savedInDB: true,
      });
    } catch (err: any) {
      console.error('Error running ML prediction or saving to DB:', err);
      res.status(500).json({ error: err.message || 'Failed to execute ML model or write to database' });
    }
  });

  // 4. Get Saved Predictions from Database
  app.get('/api/saved-predictions', async (req, res) => {
    try {
      const list = await getSavedPredictionsFromDB();
      res.json({
        count: list.length,
        data: list,
      });
    } catch (err: any) {
      console.error('Error fetching saved predictions:', err);
      res.status(500).json({ error: 'Failed to load saved predictions from database' });
    }
  });

  // 5. Farmer Listings API (Persisted in DB)
  app.get('/api/farmer-listings', async (req, res) => {
    try {
      const listings = await getFarmerListingsFromDB();
      res.json({
        count: listings.length,
        data: listings,
      });
    } catch (err: any) {
      console.error('Error fetching farmer listings:', err);
      res.status(500).json({ error: 'Failed to fetch farmer listings' });
    }
  });

  app.post('/api/farmer-listings', async (req, res) => {
    try {
      const body = req.body;
      const newListing: FarmerListing = {
        id: `fl-${Date.now()}`,
        farmerName: body.farmerName || 'Anonymous Farmer',
        farmerPhone: body.farmerPhone || '',
        location: body.location || { state: 'Punjab', district: 'Ludhiana', villageOrMarket: 'Local Market' },
        commodity: body.commodity || 'Wheat',
        variety: body.variety || 'Standard',
        grade: body.grade || 'Grade A',
        quantityQuintals: Number(body.quantityQuintals) || 10,
        askingPricePerQuintal: Number(body.askingPricePerQuintal) || 2000,
        harvestDate: body.harvestDate || new Date().toISOString().split('T')[0],
        description: body.description || '',
        status: 'Available',
        createdAt: new Date().toISOString().split('T')[0]
      };

      await insertFarmerListing(newListing);
      res.status(201).json({ message: 'Listing saved to database successfully', listing: newListing });
    } catch (err: any) {
      console.error('Error saving farmer listing:', err);
      res.status(500).json({ error: 'Failed to create listing in database' });
    }
  });

  // 6. Buyer Orders API (Persisted in DB)
  app.get('/api/buyer-orders', async (req, res) => {
    try {
      const orders = await getBuyerOrdersFromDB();
      res.json({
        count: orders.length,
        data: orders,
      });
    } catch (err: any) {
      console.error('Error fetching buyer orders:', err);
      res.status(500).json({ error: 'Failed to fetch buyer orders' });
    }
  });

  app.post('/api/buyer-orders', async (req, res) => {
    try {
      const body = req.body;
      const newOrder: BuyerOrder = {
        id: `bo-${Date.now()}`,
        listingId: body.listingId || '',
        commodityName: body.commodityName || 'Commodity Produce',
        buyerName: body.buyerName || 'Interested Buyer',
        buyerPhone: body.buyerPhone || '',
        requestedQuantityQuintals: Number(body.requestedQuantityQuintals) || 10,
        offeredPricePerQuintal: Number(body.offeredPricePerQuintal) || 2000,
        status: 'Pending',
        createdAt: new Date().toISOString().split('T')[0]
      };

      await insertBuyerOrder(newOrder);
      res.status(201).json({ message: 'Buyer order saved to database successfully', order: newOrder });
    } catch (err: any) {
      console.error('Error saving buyer order:', err);
      res.status(500).json({ error: 'Failed to create buyer order in database' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🌾 AgriFair server running on http://0.0.0.0:${PORT} with SQLite DB`);
  });
}

startServer();
