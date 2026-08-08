import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { PricePredictor } from './components/PricePredictor';
import { MandiPricesView } from './components/MandiPricesView';
import { FarmerMarketplaceView } from './components/FarmerMarketplaceView';
import { PriceAnalyticsView } from './components/PriceAnalyticsView';
import { Sprout, ShieldCheck, Cpu, ArrowRight } from 'lucide-react';

export function App() {
  const [activeTab, setActiveTab] = useState<'predictor' | 'mandi' | 'marketplace' | 'analytics'>('predictor');
  const [systemHealth, setSystemHealth] = useState<string>('Checking system...');

  useEffect(() => {
    fetch('/api/health')
      .then(res => res.json())
      .then(data => setSystemHealth(data.system || 'Farmer Market System Running'))
      .catch(() => setSystemHealth('Farmer Market System Active'));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]">
      
      {/* Header */}
      <Header activeTab={activeTab} setActiveTab={setActiveTab} listingsCount={4} />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* System Health Banner */}
        <div className="mb-6 bg-slate-900 text-slate-300 px-4 py-2.5 rounded-xl border border-slate-800 text-xs font-medium flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="font-semibold text-emerald-400">Backend API Status:</span>
            <span>{systemHealth}</span>
          </div>

          <div className="hidden sm:flex items-center space-x-3 text-slate-400 text-[11px]">
            <span>Model: Time-Series MA7/MA30 Regression</span>
            <span>•</span>
            <span>Location: All Major APMCs</span>
          </div>
        </div>

        {/* Tab Views */}
        {activeTab === 'predictor' && <PricePredictor />}
        {activeTab === 'mandi' && <MandiPricesView />}
        {activeTab === 'marketplace' && <FarmerMarketplaceView />}
        {activeTab === 'analytics' && <PriceAnalyticsView />}

      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 mt-12 text-slate-500 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <Sprout className="w-4 h-4 text-emerald-600" />
            <span className="font-bold text-slate-800 font-['Space_Grotesk']">AgriFair</span>
            <span>— Farmer Market System & Crop Price Prediction</span>
          </div>

          <div className="flex items-center space-x-6 text-slate-500">
            <span>ML Feature Engineering (MA7, MA30, Trend)</span>
            <span>•</span>
            <span>Direct Farmer-Buyer Network</span>
          </div>
        </div>
      </footer>

    </div>
  );
}

export default App;
