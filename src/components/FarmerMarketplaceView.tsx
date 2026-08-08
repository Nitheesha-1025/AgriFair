import React, { useState, useEffect } from 'react';
import { Plus, Store, MapPin, Phone, Calendar, Send, CheckCircle, Search, Filter, X, ShoppingBag } from 'lucide-react';
import { STATES_DISTRICTS_MARKETS, COMMODITY_VARIETIES } from '../data/mockData';
import { FarmerListing, BuyerOrder } from '../types';

export const FarmerMarketplaceView: React.FC = () => {
  const [listings, setListings] = useState<FarmerListing[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showBidModal, setShowBidModal] = useState<FarmerListing | null>(null);

  // Notification Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // New Listing Form state
  const [farmerName, setFarmerName] = useState('');
  const [farmerPhone, setFarmerPhone] = useState('');
  const [state, setState] = useState('Punjab');
  const [district, setDistrict] = useState('Ludhiana');
  const [village, setVillage] = useState('');
  const [commodity, setCommodity] = useState('Wheat');
  const [variety, setVariety] = useState('HD-2967');
  const [grade, setGrade] = useState('Grade A');
  const [quantity, setQuantity] = useState('100');
  const [price, setPrice] = useState('2400');
  const [description, setDescription] = useState('');

  // Bid / Order Form state
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [bidQuantity, setBidQuantity] = useState('');
  const [bidPrice, setBidPrice] = useState('');

  const fetchListings = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/farmer-listings');
      const json = await res.json();
      setListings(json.data || []);
    } catch (err) {
      console.error('Failed to load listings', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchListings();
  }, []);

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/farmer-listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          farmerName,
          farmerPhone,
          location: { state, district, villageOrMarket: village || 'Local APMC' },
          commodity,
          variety,
          grade,
          quantityQuintals: Number(quantity),
          askingPricePerQuintal: Number(price),
          description,
        }),
      });

      if (res.ok) {
        setShowCreateModal(false);
        setToastMessage('✅ Your produce listing was created successfully!');
        fetchListings();
        // Reset form
        setFarmerName('');
        setFarmerPhone('');
        setDescription('');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showBidModal) return;

    try {
      const res = await fetch('/api/buyer-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId: showBidModal.id,
          commodityName: `${showBidModal.commodity} (${showBidModal.variety})`,
          buyerName,
          buyerPhone,
          requestedQuantityQuintals: Number(bidQuantity),
          offeredPricePerQuintal: Number(bidPrice),
        }),
      });

      if (res.ok) {
        setShowBidModal(null);
        setToastMessage(`✅ Order inquiry submitted to ${showBidModal.farmerName}!`);
        setBuyerName('');
        setBuyerPhone('');
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Toast */}
      {toastMessage && (
        <div className="bg-emerald-800 text-white p-4 rounded-xl shadow-lg flex items-center justify-between font-medium text-sm">
          <span>{toastMessage}</span>
          <button onClick={() => setToastMessage(null)} className="text-emerald-200 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Header & Post Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 font-['Space_Grotesk'] tracking-tight">
            Direct Farmer Marketplace
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Connect directly with verified farmers to buy or sell harvest produce without intermediaries
          </p>
        </div>

        <button
          id="post-listing-btn"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-3 rounded-xl shadow-md transition-all text-sm"
        >
          <Plus className="w-5 h-5" />
          <span>List Produce for Sale</span>
        </button>
      </div>

      {/* Listings Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-slate-200 space-y-3">
          <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-slate-500">Loading farmer marketplace listings...</p>
        </div>
      ) : listings.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8 space-y-3">
          <Store className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-lg font-bold text-slate-800 font-['Space_Grotesk']">No Listings Available Yet</h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto">
            Be the first farmer to list your harvested crop for buyers!
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="mt-2 inline-flex items-center space-x-2 bg-emerald-600 text-white font-bold px-4 py-2 rounded-xl text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Create Listing</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {listings.map((item) => (
            <div key={item.id} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hover:border-emerald-300 transition-all flex flex-col justify-between space-y-4">
              
              <div className="space-y-3">
                {/* Header */}
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                      {item.grade}
                    </span>
                    <h3 className="text-xl font-bold text-slate-900 font-['Space_Grotesk'] mt-2">
                      {item.commodity} ({item.variety})
                    </h3>
                  </div>

                  <div className="text-right">
                    <span className="text-2xl font-extrabold text-emerald-700 font-['Space_Grotesk']">
                      ₹{item.askingPricePerQuintal}
                    </span>
                    <span className="block text-xs font-semibold text-slate-400">/ Quintal</span>
                  </div>
                </div>

                {/* Farmer Info & Location */}
                <div className="space-y-1.5 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div className="flex items-center justify-between font-bold text-slate-800">
                    <span>Farmer: {item.farmerName}</span>
                    <span className="text-emerald-600">{item.farmerPhone}</span>
                  </div>
                  <div className="flex items-center space-x-1 text-slate-500">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{item.location.villageOrMarket}, {item.location.district}, {item.location.state}</span>
                  </div>
                </div>

                {/* Description */}
                {item.description && (
                  <p className="text-xs text-slate-600 italic bg-amber-50/50 p-3 rounded-xl border border-amber-100/60">
                    "{item.description}"
                  </p>
                )}

                {/* Key Details */}
                <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    <span className="block text-slate-400 text-[10px]">Total Available</span>
                    <strong className="text-slate-800 text-sm font-bold">{item.quantityQuintals} Quintals</strong>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    <span className="block text-slate-400 text-[10px]">Harvest Date</span>
                    <strong className="text-slate-800 text-sm font-bold">{item.harvestDate}</strong>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <button
                id={`contact-farmer-${item.id}`}
                onClick={() => {
                  setShowBidModal(item);
                  setBidQuantity(item.quantityQuintals.toString());
                  setBidPrice(item.askingPricePerQuintal.toString());
                }}
                className="w-full bg-slate-900 hover:bg-emerald-600 text-white font-bold py-2.5 px-4 rounded-xl shadow-sm transition-all flex items-center justify-center space-x-2 text-sm"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Contact Farmer / Send Purchase Inquiry</span>
              </button>

            </div>
          ))}
        </div>
      )}

      {/* Modal: Create Farmer Listing */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative my-8">
            <button
              onClick={() => setShowCreateModal(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-xl font-bold text-slate-900 font-['Space_Grotesk'] mb-4 flex items-center space-x-2">
              <Store className="w-5 h-5 text-emerald-600" />
              <span>List Crop Produce for Sale</span>
            </h2>

            <form onSubmit={handleCreateListing} className="space-y-4">
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Farmer Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh Kumar"
                    value={farmerName}
                    onChange={(e) => setFarmerName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Phone Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="+91 98765 43210"
                    value={farmerPhone}
                    onChange={(e) => setFarmerPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">State</label>
                  <select
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500"
                  >
                    {Object.keys(STATES_DISTRICTS_MARKETS).map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">District</label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500"
                  >
                    {Object.keys(STATES_DISTRICTS_MARKETS[state] || {}).map((dist) => (
                      <option key={dist} value={dist}>{dist}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Village / Local APMC</label>
                <input
                  type="text"
                  placeholder="e.g. Khanna Farm Road"
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Commodity</label>
                  <select
                    value={commodity}
                    onChange={(e) => setCommodity(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500"
                  >
                    {Object.keys(COMMODITY_VARIETIES).map((cmd) => (
                      <option key={cmd} value={cmd}>{cmd}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Variety</label>
                  <select
                    value={variety}
                    onChange={(e) => setVariety(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500"
                  >
                    {(COMMODITY_VARIETIES[commodity] || []).map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Grade</label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="Super Grade">Super Grade</option>
                    <option value="Grade A">Grade A</option>
                    <option value="Medium">Medium</option>
                    <option value="FAQ">FAQ</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Quantity (Quintals)</label>
                  <input
                    type="number"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Price (₹/Quintal)</label>
                  <input
                    type="number"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Harvest Description</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Dry grain, minimal moisture content..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500"
                ></textarea>
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow-md text-sm transition-all"
              >
                Publish Produce Listing
              </button>

            </form>
          </div>
        </div>
      )}

      {/* Modal: Contact Farmer / Send Bid */}
      {showBidModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative">
            <button
              onClick={() => setShowBidModal(null)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-bold text-slate-900 font-['Space_Grotesk'] mb-1">
              Contact Farmer: {showBidModal.farmerName}
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Send purchase bid for {showBidModal.commodity} ({showBidModal.variety})
            </p>

            <form onSubmit={handleSendBid} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Your Name / Trader Firm *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Agro Traders"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Your Contact Phone *</label>
                <input
                  type="text"
                  required
                  placeholder="+91 91234 56789"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Desired Qty (Quintals)</label>
                  <input
                    type="number"
                    required
                    value={bidQuantity}
                    onChange={(e) => setBidQuantity(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Offered Price (₹/Quintal)</label>
                  <input
                    type="number"
                    required
                    value={bidPrice}
                    onChange={(e) => setBidPrice(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow-md text-sm transition-all flex items-center justify-center space-x-2"
              >
                <Send className="w-4 h-4" />
                <span>Submit Purchase Inquiry</span>
              </button>
            </form>

          </div>
        </div>
      )}

    </div>
  );
};
