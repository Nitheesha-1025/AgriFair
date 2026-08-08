import React, { useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend, AreaChart, Area } from 'recharts';
import { BarChart3, TrendingUp, Info } from 'lucide-react';
import { INITIAL_MANDI_PRICES } from '../data/mockData';

export const PriceAnalyticsView: React.FC = () => {
  const [selectedCommodity, setSelectedCommodity] = useState('Wheat');

  const selectedItem = INITIAL_MANDI_PRICES.find(p => p.commodity === selectedCommodity) || INITIAL_MANDI_PRICES[0];

  // Build 30-day chart data with MA7 and MA30 calculation
  const history = selectedItem.history30Days || [];
  const chartData = history.map((price, idx) => {
    // calculate ma7 up to this index
    const slice7 = history.slice(Math.max(0, idx - 6), idx + 1);
    const ma7 = Math.round(slice7.reduce((a, b) => a + b, 0) / slice7.length);

    // calculate ma30 up to this index
    const slice30 = history.slice(Math.max(0, idx - 29), idx + 1);
    const ma30 = Math.round(slice30.reduce((a, b) => a + b, 0) / slice30.length);

    return {
      day: `Day ${idx + 1}`,
      Price: price,
      MA7: ma7,
      MA30: ma30,
    };
  });

  return (
    <div className="space-y-6">
      
      {/* Title & Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 font-['Space_Grotesk'] tracking-tight">
            Market Price Analytics & MA Crossover Trends
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Technical indicator visualizer tracking 7-Day vs 30-Day Moving Averages for grain and produce commodities
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-sm">
          <label className="text-xs font-bold text-slate-500 uppercase">Commodity:</label>
          <select
            value={selectedCommodity}
            onChange={(e) => setSelectedCommodity(e.target.value)}
            className="bg-transparent font-bold text-slate-900 text-sm focus:outline-none"
          >
            {INITIAL_MANDI_PRICES.map((p) => (
              <option key={p.id} value={p.commodity}>{p.commodity} ({p.market})</option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Chart Card */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-6">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-bold text-slate-900 font-['Space_Grotesk']">
              {selectedItem.commodity} 30-Day Trend (₹/Quintal)
            </h3>
            <p className="text-xs text-slate-500">
              Location: {selectedItem.market}, {selectedItem.district} ({selectedItem.state})
            </p>
          </div>

          <div className="flex items-center space-x-4 text-xs font-semibold">
            <span className="flex items-center space-x-1 text-emerald-600">
              <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block"></span>
              <span>Daily Modal Price</span>
            </span>
            <span className="flex items-center space-x-1 text-indigo-600">
              <span className="w-3 h-3 rounded-full bg-indigo-500 inline-block"></span>
              <span>7-Day Moving Avg (MA7)</span>
            </span>
            <span className="flex items-center space-x-1 text-amber-600">
              <span className="w-3 h-3 rounded-full bg-amber-500 inline-block"></span>
              <span>30-Day Moving Avg (MA30)</span>
            </span>
          </div>
        </div>

        {/* Recharts Area Chart */}
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="day" stroke="#94a3b8" fontSize={11} />
              <YAxis domain={['auto', 'auto']} stroke="#94a3b8" fontSize={11} tickFormatter={(v) => `₹${v}`} />
              <Tooltip
                formatter={(value: any) => [`₹${value}`, 'Price']}
                contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', border: 'none' }}
              />
              <Area type="monotone" dataKey="Price" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#priceGradient)" />
              <Line type="monotone" dataKey="MA7" stroke="#6366f1" strokeWidth={2} dot={false} strokeDasharray="4 4" />
              <Line type="monotone" dataKey="MA30" stroke="#f59e0b" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

      </div>

      {/* Cross-Mandi Comparison Table */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
        <h3 className="text-lg font-bold text-slate-900 font-['Space_Grotesk']">
          Multi-Mandi Benchmark Summary
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="text-xs uppercase bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Commodity</th>
                <th className="py-3 px-4">Mandi Market</th>
                <th className="py-3 px-4">State</th>
                <th className="py-3 px-4">Grade</th>
                <th className="py-3 px-4">Modal Price</th>
                <th className="py-3 px-4">Daily Momentum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {INITIAL_MANDI_PRICES.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-900">{item.commodity}</td>
                  <td className="py-3 px-4">{item.market}</td>
                  <td className="py-3 px-4">{item.state}</td>
                  <td className="py-3 px-4 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full inline-block mt-2">
                    {item.grade}
                  </td>
                  <td className="py-3 px-4 font-extrabold text-slate-900">₹{item.modalPrice}</td>
                  <td className={`py-3 px-4 font-bold ${
                    item.dailyChangePercentage >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}>
                    {item.dailyChangePercentage >= 0 ? `+${item.dailyChangePercentage}%` : `${item.dailyChangePercentage}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
