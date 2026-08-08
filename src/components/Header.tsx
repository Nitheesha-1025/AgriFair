import React from 'react';
import { Sprout, TrendingUp, Store, BarChart3, Sparkles } from 'lucide-react';

interface HeaderProps {
  activeTab: 'predictor' | 'mandi' | 'marketplace' | 'analytics';
  setActiveTab: (tab: 'predictor' | 'mandi' | 'marketplace' | 'analytics') => void;
  listingsCount: number;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, setActiveTab, listingsCount }) => {
  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Branding */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('predictor')}>
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-lg shadow-emerald-900/50">
              <Sprout className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-xl tracking-tight text-white font-['Space_Grotesk']">AgriFair</span>
                <span className="bg-emerald-500/20 text-emerald-300 text-xs font-semibold px-2 py-0.5 rounded-full border border-emerald-500/30">
                  ML Powered
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium">Farmer Market & Crop Price System</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="hidden md:flex items-center space-x-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700/60">
            <button
              id="nav-predictor-tab"
              onClick={() => setActiveTab('predictor')}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'predictor'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>AI Price Predictor</span>
            </button>

            <button
              id="nav-mandi-tab"
              onClick={() => setActiveTab('mandi')}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'mandi'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>Mandi Rates</span>
            </button>

            <button
              id="nav-marketplace-tab"
              onClick={() => setActiveTab('marketplace')}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'marketplace'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Store className="w-4 h-4" />
              <span>Farmer Marketplace</span>
              {listingsCount > 0 && (
                <span className="ml-1 bg-emerald-500/30 text-emerald-300 text-xs px-1.5 py-0.2 rounded-full font-bold">
                  {listingsCount}
                </span>
              )}
            </button>

            <button
              id="nav-analytics-tab"
              onClick={() => setActiveTab('analytics')}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'analytics'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Market Analytics</span>
            </button>
          </nav>

          {/* Live Status indicator */}
          <div className="flex items-center space-x-3">
            <div className="hidden sm:flex items-center space-x-2 bg-slate-800/90 text-slate-300 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-700/80">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Live Mandi Feed</span>
            </div>
          </div>

        </div>

        {/* Mobile Navigation */}
        <div className="md:hidden flex items-center justify-around py-2 border-t border-slate-800 text-xs">
          <button
            onClick={() => setActiveTab('predictor')}
            className={`flex flex-col items-center py-1 px-2 rounded-lg ${
              activeTab === 'predictor' ? 'text-emerald-400 font-bold' : 'text-slate-400'
            }`}
          >
            <Sparkles className="w-4 h-4 mb-0.5" />
            <span>AI Predict</span>
          </button>
          <button
            onClick={() => setActiveTab('mandi')}
            className={`flex flex-col items-center py-1 px-2 rounded-lg ${
              activeTab === 'mandi' ? 'text-emerald-400 font-bold' : 'text-slate-400'
            }`}
          >
            <TrendingUp className="w-4 h-4 mb-0.5" />
            <span>Rates</span>
          </button>
          <button
            onClick={() => setActiveTab('marketplace')}
            className={`flex flex-col items-center py-1 px-2 rounded-lg ${
              activeTab === 'marketplace' ? 'text-emerald-400 font-bold' : 'text-slate-400'
            }`}
          >
            <Store className="w-4 h-4 mb-0.5" />
            <span>Market</span>
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex flex-col items-center py-1 px-2 rounded-lg ${
              activeTab === 'analytics' ? 'text-emerald-400 font-bold' : 'text-slate-400'
            }`}
          >
            <BarChart3 className="w-4 h-4 mb-0.5" />
            <span>Analytics</span>
          </button>
        </div>

      </div>
    </header>
  );
};
