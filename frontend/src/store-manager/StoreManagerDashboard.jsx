import React, { useState, useEffect } from 'react';
import { Package, AlertTriangle, ShoppingBag } from 'lucide-react';
import api from '../services/api';

export default function StoreManagerDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);

  const loadData = () => {
    api.get('/store-manager/dashboard').then((r) => setDashboard(r.data));
    api.get('/store-manager/orders').then((r) => setOrders(r.data.orders || []));
    api.get('/store-manager/products').then((r) => setProducts(r.data.products || []));
  };

  useEffect(() => {
    loadData();
  }, []);

  const updateOrderStatus = async (orderId, order_status) => {
    await api.patch(`/store-manager/orders/${orderId}/status`, { order_status });
    loadData();
  };

  const updateStock = async (spId, stock_quantity) => {
    await api.put(`/store-manager/products/${spId}`, { stock_quantity: Number(stock_quantity) });
    loadData();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Store Manager Panel {dashboard?.store ? `– ${dashboard.store.name}` : ''}
        </h1>
        <p className="text-sm text-gray-500">Manage your store inventory and incoming orders</p>
      </div>

      {dashboard && (
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-2xl border">
            <p className="text-xs text-gray-500 flex items-center gap-1"><ShoppingBag className="w-4 h-4 text-fresh-600" /> Store Orders</p>
            <p className="text-2xl font-extrabold mt-1">{dashboard.stats.total_orders}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border">
            <p className="text-xs text-gray-500">Total Store Sales</p>
            <p className="text-2xl font-extrabold mt-1">₹{dashboard.stats.total_sales}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border">
            <p className="text-xs text-gray-500 flex items-center gap-1"><AlertTriangle className="w-4 h-4 text-amber-500" /> Low Stock Alerts</p>
            <p className="text-2xl font-extrabold mt-1">{dashboard.low_stock.length}</p>
          </div>
        </div>
      )}

      {/* Orders */}
      <div className="bg-white rounded-2xl border p-5">
        <h2 className="font-bold text-gray-900 mb-4">Incoming Store Orders</h2>
        <div className="space-y-3">
          {orders.map((o) => (
            <div key={o.id} className="p-3.5 border rounded-xl flex flex-wrap justify-between items-center gap-3">
              <div>
                <p className="font-bold text-sm">{o.order_number} • ₹{o.total_amount}</p>
                <p className="text-xs text-gray-500">{o.customer_name} ({o.customer_phone}) • Status: {o.order_status}</p>
              </div>
              <div className="flex gap-2">
                {['Order Confirmed', 'Preparing', 'Ready for Pickup'].map((st) => (
                  <button
                    key={st}
                    onClick={() => updateOrderStatus(o.id, st)}
                    className="px-3 py-1.5 rounded-lg bg-fresh-50 hover:bg-fresh-100 text-fresh-800 text-xs font-semibold"
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Inventory */}
      <div className="bg-white rounded-2xl border p-5">
        <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Package className="w-5 h-5 text-fresh-600" /> Store Inventory
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {products.map((p) => (
            <div key={p.id} className="p-3 border rounded-xl flex justify-between items-center">
              <div>
                <p className="font-semibold text-sm">{p.name}</p>
                <p className="text-xs text-gray-500">₹{p.discount_price ?? p.price} • Stock: {p.stock_quantity}</p>
              </div>
              <button
                onClick={() => {
                  const val = prompt(`New stock for ${p.name}:`, p.stock_quantity);
                  if (val !== null) updateStock(p.id, val);
                }}
                className="px-2.5 py-1 rounded-lg bg-gray-900 text-white text-xs font-semibold"
              >
                Update
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
