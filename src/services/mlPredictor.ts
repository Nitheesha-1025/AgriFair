import { CropFeatureData, DateFeatures, PriceFeatures, PredictionRequest, PredictionResponse } from '../types';

export function calculateDateFeatures(arrivalDateStr: string): DateFeatures {
  const date = new Date(arrivalDateStr);
  const isValid = !isNaN(date.getTime());
  const d = isValid ? date : new Date();

  // JavaScript getDay(): 0 = Sunday, 1 = Monday...
  // Python datetime.weekday(): 0 = Monday, 6 = Sunday
  const jsDay = d.getDay();
  const pyWeekday = jsDay === 0 ? 6 : jsDay - 1;

  return {
    Year: d.getFullYear(),
    Month: d.getMonth() + 1, // 1-12
    Day: d.getDate(),
    Weekday: pyWeekday,
  };
}

export function calculatePriceFeatures(priceHistory: number[]): PriceFeatures {
  if (!priceHistory || priceHistory.length === 0) {
    return {
      Prev_Day_Price: 0,
      MA7: 0,
      MA30: 0,
      Trend: 0,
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
    Trend: Number(trend.toFixed(2)),
  };
}

export function buildFeatures(cropData: CropFeatureData, priceHistory: number[]) {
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
    ...priceFeatures,
  };
}

// Commodity Seasonality Factor Dictionary (Monthly multiplier adjustment)
const SEASONALITY_FACTORS: Record<string, number[]> = {
  Wheat: [1.02, 1.04, 1.01, 0.95, 0.94, 0.96, 0.98, 1.00, 1.01, 1.03, 1.04, 1.03],
  'Paddy (Dhan)': [0.98, 0.99, 1.01, 1.03, 1.05, 1.04, 1.02, 1.00, 0.96, 0.93, 0.94, 0.96],
  Cotton: [0.95, 0.96, 0.98, 1.02, 1.05, 1.06, 1.04, 1.02, 0.99, 0.96, 0.94, 0.95],
  Onion: [0.92, 0.90, 0.93, 0.97, 1.02, 1.08, 1.12, 1.15, 1.18, 1.14, 1.05, 0.96],
  Potato: [0.91, 0.90, 0.92, 0.96, 1.01, 1.05, 1.08, 1.10, 1.09, 1.06, 0.99, 0.94],
  Tomato: [1.10, 1.05, 0.98, 0.95, 1.02, 1.15, 1.25, 1.20, 1.10, 1.00, 0.95, 1.02],
  Maize: [0.97, 0.98, 1.00, 1.02, 1.04, 1.03, 1.01, 0.99, 0.95, 0.94, 0.96, 0.97],
  Soybean: [0.99, 1.01, 1.03, 1.05, 1.06, 1.04, 1.02, 0.98, 0.94, 0.92, 0.95, 0.97],
  Mustard: [0.93, 0.92, 0.94, 0.98, 1.02, 1.05, 1.06, 1.04, 1.03, 1.01, 0.98, 0.95],
};

export function predictCropPrice(request: PredictionRequest): PredictionResponse {
  const { cropData, priceHistory } = request;
  const features = buildFeatures(cropData, priceHistory);

  const prevDayPrice = features.Prev_Day_Price || 3200;
  const ma7 = features.MA7 || prevDayPrice;
  const ma30 = features.MA30 || prevDayPrice;
  const trend = features.Trend || 0;

  // 1. Trend Momentum Signal
  const trendPercentage = ma7 > 0 ? (trend / ma7) : 0;
  
  // 2. MA Crossover Signal (Short term vs Long term)
  const maRatio = ma30 > 0 ? (ma7 / ma30) : 1.0;
  const crossoverSignal = maRatio - 1.0; // Positive = bullish, Negative = bearish

  // 3. Seasonality Impact
  const monthIdx = (features.Month - 1) % 12;
  const commodityFactors = SEASONALITY_FACTORS[cropData.Commodity] || [1,1,1,1,1,1,1,1,1,1,1,1];
  const seasonalMultiplier = commodityFactors[monthIdx];

  // 4. Grade Premium
  let gradeBonus = 0;
  if (cropData.Grade === 'Super Grade') gradeBonus = 0.05;
  else if (cropData.Grade === 'Grade A' || cropData.Grade === 'Superior') gradeBonus = 0.03;
  else if (cropData.Grade === 'Medium') gradeBonus = 0.01;

  // Combined prediction factor
  const combinedAdjustment = (trendPercentage * 0.35) + (crossoverSignal * 0.40) + ((seasonalMultiplier - 1.0) * 0.25) + gradeBonus;
  
  // Predict price for target arrival date
  let predictedPrice = Math.round(prevDayPrice * (1 + combinedAdjustment));
  if (predictedPrice < 100) predictedPrice = 100;

  // Recommendation & Trend direction
  let recommendation: 'SELL_NOW' | 'HOLD_STOCK' | 'MONITOR' = 'MONITOR';
  let trendDirection: 'UP' | 'DOWN' | 'STABLE' = 'STABLE';

  const priceDiff = predictedPrice - prevDayPrice;
  const percentChange = (priceDiff / prevDayPrice) * 100;

  if (percentChange >= 2.0) {
    recommendation = 'HOLD_STOCK';
    trendDirection = 'UP';
  } else if (percentChange <= -2.0) {
    recommendation = 'SELL_NOW';
    trendDirection = 'DOWN';
  } else {
    recommendation = 'MONITOR';
    trendDirection = 'STABLE';
  }

  // Confidence calculation based on historical data points available
  const dataPointsCount = priceHistory.length;
  const confidenceScore = Math.min(96, Math.max(72, 70 + (dataPointsCount * 0.8)));

  const spread = Math.round(predictedPrice * 0.035);
  const priceRangeMin = predictedPrice - spread;
  const priceRangeMax = predictedPrice + spread;

  const seasonalityImpactDesc = seasonalMultiplier > 1.02
    ? `Peak seasonal demand in Month ${features.Month} (+${((seasonalMultiplier - 1)*100).toFixed(1)}% demand)`
    : seasonalMultiplier < 0.98
    ? `Harvest arrival surge in Month ${features.Month} (${((seasonalMultiplier - 1)*100).toFixed(1)}% price pressure)`
    : `Stable off-season market conditions`;

  const movingAvgSignalDesc = ma7 > ma30
    ? `Bullish 7-day MA (₹${ma7.toFixed(0)}) > 30-day MA (₹${ma30.toFixed(0)})`
    : ma7 < ma30
    ? `Bearish 7-day MA (₹${ma7.toFixed(0)}) < 30-day MA (₹${ma30.toFixed(0)})`
    : `Balanced moving average trends`;

  const demandSignalDesc = trend > 0
    ? `Recent price momentum is positive (+₹${trend.toFixed(0)} above 7D average)`
    : trend < 0
    ? `Recent price momentum is soft (-₹${Math.abs(trend).toFixed(0)} below 7D average)`
    : `Steady buyer inquiry levels in ${cropData.Market}`;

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
      Weekday: features.Weekday,
    },
    recommendation,
    trendDirection,
    confidenceScore: Math.round(confidenceScore),
    priceRangeMin,
    priceRangeMax,
    factors: {
      seasonalityImpact: seasonalityImpactDesc,
      movingAvgSignal: movingAvgSignalDesc,
      demandSignal: demandSignalDesc,
    }
  };
}
