import React, { useState, useEffect } from 'react';
import { Sparkles, Calendar, DollarSign, Calculator, ArrowUpRight, ArrowDownRight, Minus, AlertCircle, CheckCircle2, TrendingUp, Cpu, Database, History, RefreshCw } from 'lucide-react';
import { STATES_DISTRICTS_MARKETS, COMMODITY_VARIETIES, INITIAL_MANDI_PRICES } from '../data/mockData';
import { PredictionResponse } from '../types';

interface SavedPredictionRecord {
  id: number;
  commodity: string;
  variety: string;
  state: string;
  district: string;
  market: string;
  grade: string;
  arrivalDate: string;
  predictedPrice: number;
  prevDayPrice: number;
  ma7: number;
  ma30: number;
  trend: number;
  recommendation: string;
  confidenceScore: number;
  priceRangeMin: number;
  priceRangeMax: number;
  createdAt: string;
}

export const PricePredictor: React.FC = () => {
  const [state, setState] = useState('Punjab');
  const [district, setDistrict] = useState('Ludhiana');
  const [market, setMarket] = useState('Khanna Grain Market');
  const [commodity, setCommodity] = useState('Wheat');
  const [variety, setVariety] = useState('HD-2967');
  const [grade, setGrade] = useState<'FAQ' | 'Grade A' | 'Medium' | 'Superior' | 'Super Grade'>('Grade A');
  const [arrivalDate, setArrivalDate] = useState(() => new Date().toISOString().split('T')[0]);

  // Price history input
  const [priceHistoryStr, setPriceHistoryStr] = useState('2300, 2320, 2340, 2350, 2365, 2370, 2380');

  const [dbStatus, setDbStatus] = useState<{ isSupabase?: boolean; type?: string; host?: string; database?: string } | null>(null);
  const [prediction, setPrediction] = useState<(PredictionResponse & { databaseId?: number; createdAt?: string; savedInDB?: boolean }) | null>(null);

  useEffect(() => {
    fetch('/api/db-status')
      .then(res => res.json())
      .then(data => setDbStatus(data))
      .catch(err => console.error('Error getting DB status', err));
  }, []);
  const [savedRecords, setSavedRecords] = useState<SavedPredictionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auto-update districts when state changes
  useEffect(() => {
    const districts = Object.keys(STATES_DISTRICTS_MARKETS[state] || {});
    if (districts.length > 0 && !districts.includes(district)) {
      setDistrict(districts[0]);
    }
  }, [state]);

  // Auto-update markets when district changes
  useEffect(() => {
    const markets = STATES_DISTRICTS_MARKETS[state]?.[district] || [];
    if (markets.length > 0 && !markets.includes(market)) {
      setMarket(markets[0]);
    }
  }, [state, district]);

  // Auto-update varieties when commodity changes
  useEffect(() => {
    const varieties = COMMODITY_VARIETIES[commodity] || [];
    if (varieties.length > 0 && !varieties.includes(variety)) {
      setVariety(varieties[0]);
    }

    const matched = INITIAL_MANDI_PRICES.find(p => p.commodity === commodity);
    if (matched && matched.history30Days) {
      setPriceHistoryStr(matched.history30Days.slice(-10).join(', '));
    }
  }, [commodity]);

  const fetchSavedPredictions = async () => {
    setLoadingHistory(true);
    try {
      const res = await fetch('/api/saved-predictions');
      const json = await res.json();
      setSavedRecords(json.data || []);
    } catch (err) {
      console.error('Failed to load saved database predictions', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleRunPrediction = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError(null);

    const parsedPrices = priceHistoryStr
      .split(',')
      .map(p => parseFloat(p.trim()))
      .filter(p => !isNaN(p) && p > 0);

    const historyToUse = parsedPrices.length > 0 ? parsedPrices : [2300, 2320, 2340, 2350, 2365, 2370, 2380];

    try {
      const response = await fetch('/api/predict-price', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cropData: {
            State: state,
            District: district,
            Market: market,
            Commodity: commodity,
            Variety: variety,
            Grade: grade,
            Arrival_Date: arrivalDate,
          },
          priceHistory: historyToUse,
        }),
      });

      if (!response.ok) {
        throw new Error('Server error running ML prediction model');
      }

      const data = await response.json();
      setPrediction(data);

      // Refresh saved database records list
      fetchSavedPredictions();
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to predict crop price');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleRunPrediction();
    fetchSavedPredictions();
  }, []);

  return (
    <div className="space-y-8">
      
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-slate-900 to-teal-900 text-white rounded-2xl p-6 sm:p-8 shadow-xl border border-emerald-800/40 relative overflow-hidden">
        <div className="absolute right-0 top-0 opacity-10 pointer-events-none transform translate-x-8 -translate-y-8">
          <Database className="w-80 h-80 text-emerald-400" />
        </div>
        
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center space-x-2 bg-emerald-500/20 text-emerald-300 text-xs font-bold px-3 py-1 rounded-full border border-emerald-500/30 mb-3">
            <Database className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              Connected to {dbStatus?.type || 'Supabase PostgreSQL'}: {dbStatus?.host || 'db.brcpkoyafiuwssxnobck.supabase.co'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-['Space_Grotesk'] text-white tracking-tight">
            Real-Time ML Crop Price Prediction & Supabase Sync
          </h1>
          <p className="mt-2 text-slate-300 text-sm sm:text-base leading-relaxed">
            Every predicted crop price is generated by our time-series ML regression model and automatically saved into your Supabase PostgreSQL database (Host: <code className="text-emerald-300 bg-black/40 px-1.5 py-0.5 rounded font-mono text-xs">db.brcpkoyafiuwssxnobck.supabase.co</code>, DB: <code className="text-emerald-300 bg-black/40 px-1.5 py-0.5 rounded font-mono text-xs">postgres</code>).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Input Form */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
          <div className="flex items-center space-x-2 pb-4 border-b border-slate-100 mb-5">
            <Calculator className="w-5 h-5 text-emerald-600" />
            <h2 className="text-lg font-bold text-slate-900 font-['Space_Grotesk']">Check Current Market Price</h2>
          </div>

          <form onSubmit={handleRunPrediction} className="space-y-4">
            
            {/* State & District */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">State</label>
                <select
                  id="predict-state-select"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  {Object.keys(STATES_DISTRICTS_MARKETS).map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">District</label>
                <select
                  id="predict-district-select"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  {Object.keys(STATES_DISTRICTS_MARKETS[state] || {}).map((dist) => (
                    <option key={dist} value={dist}>{dist}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Market Selection */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Mandi / Market</label>
              <select
                id="predict-market-select"
                value={market}
                onChange={(e) => setMarket(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                {(STATES_DISTRICTS_MARKETS[state]?.[district] || []).map((mkt) => (
                  <option key={mkt} value={mkt}>{mkt}</option>
                ))}
              </select>
            </div>

            {/* Commodity & Variety */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Commodity</label>
                <select
                  id="predict-commodity-select"
                  value={commodity}
                  onChange={(e) => setCommodity(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  {Object.keys(COMMODITY_VARIETIES).map((cmd) => (
                    <option key={cmd} value={cmd}>{cmd}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Variety</label>
                <select
                  id="predict-variety-select"
                  value={variety}
                  onChange={(e) => setVariety(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  {(COMMODITY_VARIETIES[commodity] || []).map((v) => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Grade & Target Arrival Date */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Quality Grade</label>
                <select
                  id="predict-grade-select"
                  value={grade}
                  onChange={(e) => setGrade(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  <option value="Super Grade">Super Grade (+5%)</option>
                  <option value="Grade A">Grade A (+3%)</option>
                  <option value="Superior">Superior (+3%)</option>
                  <option value="Medium">Medium (+1%)</option>
                  <option value="FAQ">FAQ (Fair Average)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Arrival Date</label>
                <input
                  id="predict-date-input"
                  type="date"
                  value={arrivalDate}
                  onChange={(e) => setArrivalDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Historical Price Input */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  DB/Recent Price Series (₹/Quintal)
                </label>
              </div>
              <input
                id="predict-price-history-input"
                type="text"
                value={priceHistoryStr}
                onChange={(e) => setPriceHistoryStr(e.target.value)}
                placeholder="e.g. 2300, 2320, 2340, 2350, 2380"
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            {/* Run Prediction & Save to DB Button */}
            <button
              id="predict-submit-btn"
              type="submit"
              disabled={loading}
              className="w-full mt-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 px-4 rounded-xl shadow-md transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Querying DB & Predicting Price...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span>Check Current Price & Save to DB</span>
                </>
              )}
            </button>

          </form>
        </div>

        {/* Right Column: Prediction Results & DB Sync Status */}
        <div className="lg:col-span-7 space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl flex items-center space-x-3">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}

          {prediction && (
            <div className="space-y-6">
              
              {/* Primary Output Card */}
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 relative overflow-hidden">
                
                {/* Database Persisted Confirmation Badge */}
                {prediction.savedInDB && (
                  <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-800 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Newly predicted price saved in Supabase PostgreSQL! (Record #{prediction.databaseId})</span>
                    </div>
                    <span className="text-[10px] text-emerald-600 font-mono">{prediction.createdAt?.split('T')[1]?.slice(0,8)}</span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Spot ML Forecast Price</span>
                    <h3 className="text-3xl font-extrabold text-slate-900 font-['Space_Grotesk'] mt-0.5">
                      ₹{prediction.predictedPrice.toLocaleString()} <span className="text-sm font-semibold text-slate-500">/ Quintal</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Expected Range: <strong className="text-slate-700">₹{prediction.priceRangeMin.toLocaleString()} - ₹{prediction.priceRangeMax.toLocaleString()}</strong>
                    </p>
                  </div>

                  {/* Recommendation Badge */}
                  <div className="flex flex-col items-start sm:items-end">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Actionable Recommendation</span>
                    {prediction.recommendation === 'HOLD_STOCK' && (
                      <div className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-4 py-2 rounded-xl flex items-center space-x-2 font-bold text-sm">
                        <ArrowUpRight className="w-5 h-5 text-emerald-600" />
                        <span>HOLD STOCK (Bullish Trend)</span>
                      </div>
                    )}
                    {prediction.recommendation === 'SELL_NOW' && (
                      <div className="bg-rose-50 text-rose-700 border border-rose-200 px-4 py-2 rounded-xl flex items-center space-x-2 font-bold text-sm">
                        <ArrowDownRight className="w-5 h-5 text-rose-600" />
                        <span>SELL NOW (Bearish Pressure)</span>
                      </div>
                    )}
                    {prediction.recommendation === 'MONITOR' && (
                      <div className="bg-amber-50 text-amber-700 border border-amber-200 px-4 py-2 rounded-xl flex items-center space-x-2 font-bold text-sm">
                        <Minus className="w-5 h-5 text-amber-600" />
                        <span>STABLE (Monitor Prices)</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Model Confidence & Prev Day Price bar */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 text-center">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="block text-xs font-medium text-slate-500">Prev Day Price</span>
                    <span className="text-base font-bold text-slate-900">₹{prediction.prevDayPrice}</span>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="block text-xs font-medium text-slate-500">7-Day Moving Avg</span>
                    <span className="text-base font-bold text-slate-900">₹{prediction.ma7}</span>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="block text-xs font-medium text-slate-500">30-Day Moving Avg</span>
                    <span className="text-base font-bold text-slate-900">₹{prediction.ma30}</span>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="block text-xs font-medium text-slate-500">Confidence Score</span>
                    <span className="text-base font-bold text-emerald-600">{prediction.confidenceScore}%</span>
                  </div>
                </div>

              </div>

              {/* Feature Signals */}
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-3 text-xs">
                <h4 className="font-bold text-slate-900 font-['Space_Grotesk'] text-sm">Feature Engineering Drivers</h4>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60">
                  <strong>Seasonality Signal: </strong>{prediction.factors.seasonalityImpact}
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60">
                  <strong>Moving Avg Crossover: </strong>{prediction.factors.movingAvgSignal}
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60">
                  <strong>Momentum Vector: </strong>{prediction.factors.demandSignal}
                </div>
              </div>

            </div>
          )}
        </div>

      </div>

      {/* Bottom Section: Database Stored Predictions History */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <History className="w-5 h-5 text-emerald-600" />
            <h3 className="text-lg font-bold text-slate-900 font-['Space_Grotesk']">
              Database Saved Predictions Log
            </h3>
          </div>

          <button
            onClick={fetchSavedPredictions}
            className="inline-flex items-center space-x-1.5 text-xs text-slate-600 hover:text-emerald-600 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200 transition-all font-semibold"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingHistory ? 'animate-spin' : ''}`} />
            <span>Refresh DB Records</span>
          </button>
        </div>

        {savedRecords.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">No predictions stored in database yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">DB ID</th>
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">Commodity & Variety</th>
                  <th className="py-2.5 px-3">Market / State</th>
                  <th className="py-2.5 px-3">Predicted Price</th>
                  <th className="py-2.5 px-3">MA7 / MA30</th>
                  <th className="py-2.5 px-3">Action Recommendation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {savedRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-400">#{rec.id}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-500">
                      {rec.createdAt ? new Date(rec.createdAt).toLocaleTimeString() : 'Just now'}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">
                      {rec.commodity} ({rec.variety})
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">
                      {rec.market}, {rec.state}
                    </td>
                    <td className="py-2.5 px-3 font-extrabold text-emerald-700">
                      ₹{rec.predictedPrice}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-500">
                      ₹{rec.ma7} / ₹{rec.ma30}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                        rec.recommendation === 'HOLD_STOCK' ? 'bg-emerald-100 text-emerald-800' :
                        rec.recommendation === 'SELL_NOW' ? 'bg-rose-100 text-rose-800' :
                        'bg-amber-100 text-amber-800'
                      }`}>
                        {rec.recommendation}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};
