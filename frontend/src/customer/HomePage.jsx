import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Star, Clock, Plus, Store, ArrowRight } from 'lucide-react';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { selectedStore, selectStore, addToCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [stores, setStores] = useState([]);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('');
  const [sort, setSort] = useState('popular');
  const [toast, setToast] = useState('');

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data.categories || []));
    api.get('/stores').then((r) => {
      const list = r.data.stores || [];
      setStores(list);
      if (!selectedStore && list.length > 0) {
        selectStore(list[0]);
      }
    });
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedStore?.id) params.set('store_id', selectedStore.id);
    if (activeCategory) params.set('category_id', activeCategory);
    if (search) params.set('search', search);
    if (sort) params.set('sort', sort);
    api.get(`/products?${params.toString()}`).then((r) => setProducts(r.data.products || []));
  }, [selectedStore, activeCategory, search, sort]);

  const handleAdd = async (storeProductId) => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await addToCart(storeProductId, 1);
      setToast('Added to cart');
      setTimeout(() => setToast(''), 2000);
    } catch (err) {
      setToast(err.response?.data?.message || 'Could not add item');
      setTimeout(() => setToast(''), 2500);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-fresh-800 text-white px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium">
          {toast}
        </div>
      )}

      {/* Hero Banner */}
      <section className="bg-gradient-to-r from-fresh-800 via-fresh-700 to-fresh-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 grid md:grid-cols-2 gap-8 items-center">
          <div>
            <span className="inline-block bg-fresh-900/50 text-fresh-100 text-xs font-semibold px-3 py-1 rounded-full mb-3">
              20-Minute Express Delivery
            </span>
            <h1 className="text-3xl md:text-5xl font-extrabold leading-tight mb-4">
              Farm-Fresh Groceries, Delivered to Your Door
            </h1>
            <p className="text-fresh-100 text-sm md:text-base mb-6 max-w-lg">
              Shop from trusted neighborhood supermarkets. Fresh fruits, organic vegetables, dairy,
              bakery &amp; daily essentials with live GPS order tracking.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 max-w-lg">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search mangoes, milk, bread..."
                  className="w-full pl-10 pr-4 py-3 rounded-xl text-gray-900 text-sm outline-none shadow-sm"
                />
              </div>
              <Link
                to="/stores"
                className="inline-flex items-center justify-center gap-2 bg-white text-fresh-800 font-semibold px-5 py-3 rounded-xl text-sm hover:bg-fresh-50 transition"
              >
                <Store className="w-4 h-4" />
                Switch Store
              </Link>
            </div>
          </div>
          <div className="hidden md:flex justify-end">
            <img
              src="https://images.unsplash.com/photo-1542838132-92c53300491e?w=700&q=80"
              alt="Fresh groceries"
              className="rounded-2xl shadow-2xl w-full max-w-md object-cover h-72"
            />
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        {/* Categories */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">Shop by Category</h2>
            {activeCategory && (
              <button
                onClick={() => setActiveCategory('')}
                className="text-sm text-fresh-700 font-semibold hover:underline"
              >
                Show All
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-3">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(activeCategory === cat.id ? '' : cat.id)}
                className={`p-2.5 rounded-2xl border text-center transition bg-white hover:shadow-md ${
                  activeCategory === cat.id
                    ? 'border-fresh-600 ring-2 ring-fresh-200'
                    : 'border-gray-200'
                }`}
              >
                <img
                  src={cat.image_url}
                  alt={cat.name}
                  className="w-12 h-12 rounded-xl object-cover mx-auto mb-2"
                />
                <p className="text-xs font-semibold text-gray-800 line-clamp-2">{cat.name}</p>
              </button>
            ))}
          </div>
        </section>

        {/* Featured Stores */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">Featured Stores</h2>
            <Link to="/stores" className="text-sm text-fresh-700 font-semibold flex items-center gap-1">
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {stores.map((s) => (
              <div
                key={s.id}
                onClick={() => selectStore(s)}
                className={`cursor-pointer p-4 rounded-2xl bg-white border transition flex items-center justify-between ${
                  selectedStore?.id === s.id
                    ? 'border-fresh-600 ring-2 ring-fresh-100'
                    : 'border-gray-200 hover:border-fresh-300'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-gray-900">{s.name}</h3>
                    {selectedStore?.id === s.id && (
                      <span className="text-xs bg-fresh-100 text-fresh-800 px-2 py-0.5 rounded-full font-semibold">
                        Selected
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{s.address}, {s.city}</p>
                  <div className="flex items-center gap-4 mt-2 text-xs text-gray-600">
                    <span className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" /> {s.rating}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-fresh-600" /> {s.delivery_time_mins} mins
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Products */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-xl font-bold text-gray-900">
              {selectedStore ? `Products at ${selectedStore.name}` : 'Fresh Products'}
            </h2>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="px-3 py-2 rounded-xl border border-gray-300 bg-white text-sm"
            >
              <option value="popular">Popular</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>

          {products.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center text-gray-500 border border-gray-200">
              No products found matching your filter.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {products.map((p) => {
                const effectivePrice = p.discount_price ?? p.price;
                return (
                  <div
                    key={p.store_product_id}
                    className="bg-white rounded-2xl border border-gray-200 p-3.5 flex flex-col justify-between hover:shadow-md transition"
                  >
                    <div>
                      <div className="relative mb-3">
                        <img
                          src={p.image_url}
                          alt={p.name}
                          className="w-full h-40 object-cover rounded-xl bg-gray-100"
                        />
                        {p.discount_price && (
                          <span className="absolute top-2 left-2 bg-fresh-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                            SAVE ₹{Math.round(p.price - p.discount_price)}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-semibold text-fresh-700 uppercase">{p.category_name}</p>
                      <h3 className="font-bold text-gray-900 text-sm mt-0.5 line-clamp-1">{p.name}</h3>
                      <p className="text-xs text-gray-500">{p.unit}</p>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div>
                        <span className="font-extrabold text-gray-900">₹{effectivePrice}</span>
                        {p.discount_price && (
                          <span className="text-xs text-gray-400 line-through ml-1.5">₹{p.price}</span>
                        )}
                      </div>
                      <button
                        onClick={() => handleAdd(p.store_product_id)}
                        disabled={p.stock_quantity <= 0}
                        className="inline-flex items-center gap-1 bg-fresh-700 hover:bg-fresh-800 text-white text-xs font-semibold px-3 py-1.5 rounded-xl transition disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {p.stock_quantity > 0 ? 'Add' : 'Out'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <footer className="bg-white border-t border-gray-200 mt-16 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-gray-500">
          <p className="font-semibold text-fresh-800">FRESHMART Grocery Marketplace</p>
          <p>Support: support@freshmart.com | +91 80 4123 4567</p>
        </div>
      </footer>
    </div>
  );
}
