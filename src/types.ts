export interface CropFeatureData {
  State: string;
  District: string;
  Market: string;
  Commodity: string;
  Variety: string;
  Grade: string;
  Arrival_Date: string; // YYYY-MM-DD
}

export interface DateFeatures {
  Year: number;
  Month: number;
  Day: number;
  Weekday: number;
}

export interface PriceFeatures {
  Prev_Day_Price: number;
  MA7: number;
  MA30: number;
  Trend: number;
}

export interface PredictionRequest {
  cropData: CropFeatureData;
  priceHistory: number[];
}

export interface PredictionResponse {
  predictedPrice: number;
  prevDayPrice: number;
  ma7: number;
  ma30: number;
  trend: number;
  dateFeatures: DateFeatures;
  recommendation: 'SELL_NOW' | 'HOLD_STOCK' | 'MONITOR';
  trendDirection: 'UP' | 'DOWN' | 'STABLE';
  confidenceScore: number; // percentage e.g. 92%
  priceRangeMin: number;
  priceRangeMax: number;
  factors: {
    seasonalityImpact: string;
    movingAvgSignal: string;
    demandSignal: string;
  };
}

export interface MandiPriceItem {
  id: string;
  state: string;
  district: string;
  market: string;
  commodity: string;
  variety: string;
  grade: 'FAQ' | 'Grade A' | 'Medium' | 'Superior' | 'Super Grade';
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  arrivalDate: string;
  dailyChangePercentage: number;
  history30Days: number[];
}

export interface FarmerListing {
  id: string;
  farmerName: string;
  farmerPhone: string;
  location: {
    state: string;
    district: string;
    villageOrMarket: string;
  };
  commodity: string;
  variety: string;
  grade: string;
  quantityQuintals: number;
  askingPricePerQuintal: number;
  harvestDate: string;
  description: string;
  status: 'Available' | 'Sold' | 'Reserved';
  createdAt: string;
}

export interface BuyerOrder {
  id: string;
  listingId: string;
  commodityName: string;
  buyerName: string;
  buyerPhone: string;
  requestedQuantityQuintals: number;
  offeredPricePerQuintal: number;
  status: 'Pending' | 'Accepted' | 'Rejected';
  createdAt: string;
}
