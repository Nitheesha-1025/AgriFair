import React, { useState, useEffect } from 'react';
import { Search, Filter, RefreshCw, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, MapPin, Tag } from 'lucide-react';
import { STATES_DISTRICTS_MARKETS, COMMODITY_VARIETIES } from '../data/mockData';
import { MandiPriceItem } from '../types';

export const MandiPricesView: React.FC = () => {
  const [prices, setPrices] = useState<MandiPriceItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [stateFilter, setStateFilter] = useState('All');
  const [districtFilter, setDistrictFilter] = useState('All');
  const [marketFilter, setMarketFilter] = useState('All');
  const [commodityFilter, setCommodityFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchMandiPrices = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (stateFilter !== 'All') params.append('state', stateFilter);
      if (districtFilter !== 'All') params.append('district', districtFilter);
      if (marketFilter !== 'All') params.append('market', marketFilter);
      if (commodityFilter !== 'All') params.append('commodity', commodityFilter);

      const res = await fetch(`/api/mandi-prices?${params.toString()}`);
      const json = await res.json();
      setPrices(json.data || []);
    } catch (err) {
      console.error('Failed to load mandi prices', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMandiPrices();
  }, [stateFilter, districtFilter, marketFilter, commodityFilter]);

  // Client side search query filtering
  const filteredPrices = prices.filter((item) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      item.commodity.toLowerCase().includes(query) ||
      item.variety.toLowerCase().includes(query) ||
      item.market.toLowerCase().includes(query) ||
      item.state.toLowerCase().includes(query) ||
      item.district.toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6">
      
      {/* Title & Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 font-['Space_Grotesk'] tracking-tight">
            Live Mandi Market Rates
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Real-time daily arrivals & commodity prices across APMCs and Grain Markets
          </p>
        </div>

        <button
          onClick={fetchMandiPrices}
          className="inline-flex items-center space-x-2 bg-white hover:bg-slate-50 text-slate-700 font-semibold px-4 py-2.5 rounded-xl border border-slate-200 shadow-sm text-sm transition-all"
        >
          <RefreshCw className={`w-4 h-4 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Rates</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          
          {/* Search Box */}
          <div className="md:col-span-1 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search crop or mandi..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          {/* State Filter */}
          <div>
            <select
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setDistrictFilter('All');
                setMarketFilter('All');
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-900 font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            >
              <option value="All">All States</option>
              {Object.keys(STATES_DISTRICTS_MARKETS).map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>

          {/* District Filter */}
          <div>
            <select
              value={districtFilter}
              onChange={(e) => {
                setDistrictFilter(e.target.value);
                setMarketFilter('All');
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-900 font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            >
              <option value="All">All Districts</option>
              {stateFilter !== 'All' &&
                Object.keys(STATES_DISTRICTS_MARKETS[stateFilter] || {}).map((dist) => (
                  <option key={dist} value={dist}>{dist}</option>
                ))}
            </select>
          </div>

          {/* Market Filter */}
          <div>
            <select
              value={marketFilter}
              onChange={(e) => setMarketFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-900 font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            >
              <option value="All">All Mandis</option>
              {stateFilter !== 'All' && districtFilter !== 'All' &&
                (STATES_DISTRICTS_MARKETS[stateFilter]?.[districtFilter] || []).map((mkt) => (
                  <option key={mkt} value={mkt}>{mkt}</option>
                ))}
            </select>
          </div>

          {/* Commodity Filter */}
          <div>
            <select
              value={commodityFilter}
              onChange={(e) => setCommodityFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-900 font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            >
              <option value="All">All Commodities</option>
              {Object.keys(COMMODITY_VARIETIES).map((cmd) => (
                <option key={cmd} value={cmd}>{cmd}</option>
              ))}
            </select>
          </div>

        </div>
      </div>

      {/* Price Cards Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-slate-200 space-y-3">
          <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-slate-500">Fetching latest APMC mandi arrival records...</p>
        </div>
      ) : filteredPrices.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8 space-y-2">
          <Tag className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800 font-['Space_Grotesk']">No Mandi Records Found</h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto">
            Try resetting your filters or searching for another commodity or state.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPrices.map((item) => (
            <div key={item.id} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 hover:border-emerald-300 transition-all space-y-4">
              
              {/* Card Header: Commodity & Grade */}
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
                    {item.grade}
                  </span>
                  <h3 className="text-xl font-bold text-slate-900 font-['Space_Grotesk'] mt-2">
                    {item.commodity}
                  </h3>
                  <p className="text-xs font-medium text-slate-500">Variety: {item.variety}</p>
                </div>

                {/* Daily Change Badge */}
                <div className={`flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                  item.dailyChangePercentage >= 0
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}>
                  {item.dailyChangePercentage >= 0 ? (
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  ) : (
                    <ArrowDownRight className="w-3.5 h-3.5" />
                  )}
                  <span>{item.dailyChangePercentage >= 0 ? `+${item.dailyChangePercentage}%` : `${item.dailyChangePercentage}%`}</span>
                </div>
              </div>

              {/* Location Badge */}
              <div className="flex items-center space-x-1.5 text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate font-medium">{item.market}, {item.district}, {item.state}</span>
              </div>

              {/* Modal Price & Min/Max */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
                <div className="bg-slate-50 p-2 rounded-lg">
                  <span className="block text-[10px] uppercase font-bold text-slate-400">Min Rate</span>
                  <span className="text-sm font-bold text-slate-700">₹{item.minPrice}</span>
                </div>
                <div className="bg-emerald-50 p-2 rounded-lg border border-emerald-100">
                  <span className="block text-[10px] uppercase font-bold text-emerald-600">Modal Rate</span>
                  <span className="text-base font-extrabold text-emerald-800">₹{item.modalPrice}</span>
                </div>
                <div className="bg-slate-50 p-2 rounded-lg">
                  <span className="block text-[10px] uppercase font-bold text-slate-400">Max Rate</span>
                  <span className="text-sm font-bold text-slate-700">₹{item.maxPrice}</span>
                </div>
              </div>

              <div className="text-[11px] text-slate-400 text-right">
                Arrival Date: {item.arrivalDate}
              </div>

            </div>
          ))}
        </div>
      )}

    </div>
  );
};
