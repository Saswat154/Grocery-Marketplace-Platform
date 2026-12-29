import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, Clock, MapPin, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { useCart } from '../context/CartContext';

export default function StoresPage() {
  const [stores, setStores] = useState([]);
  const { selectedStore, selectStore } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/stores').then((r) => setStores(r.data.stores || []));
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Browse Grocery Stores</h1>
      <p className="text-sm text-gray-500 mb-6">Select a store to shop its local inventory and prices.</p>

      <div className="grid md:grid-cols-2 gap-5">
        {stores.map((s) => {
          const isSelected = selectedStore?.id === s.id;
          return (
            <div
              key={s.id}
              className={`bg-white rounded-2xl border p-5 transition ${
                isSelected ? 'border-fresh-600 ring-2 ring-fresh-100' : 'border-gray-200'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <h2 className="text-lg font-bold text-gray-900">{s.name}</h2>
                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                    s.is_open ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'
                  }`}
                >
                  {s.is_open ? 'Open' : 'Closed'}
                </span>
              </div>
              <p className="text-sm text-gray-600 mb-3">{s.description}</p>
              <div className="text-xs text-gray-500 space-y-1 mb-4">
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-fresh-600" /> {s.address}, {s.city} - {s.pincode}
                </p>
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" /> {s.rating} ({s.total_reviews} reviews)
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-fresh-600" /> {s.delivery_time_mins} mins
                  </span>
                </div>
              </div>
              <button
                onClick={() => {
                  selectStore(s);
                  navigate('/');
                }}
                className={`w-full py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition ${
                  isSelected
                    ? 'bg-fresh-100 text-fresh-800'
                    : 'bg-fresh-700 hover:bg-fresh-800 text-white'
                }`}
              >
                {isSelected && <CheckCircle2 className="w-4 h-4" />}
                {isSelected ? 'Selected Store' : 'Shop from this Store'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
