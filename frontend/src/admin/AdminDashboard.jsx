import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { DollarSign, ShoppingBag, Users, Store, Truck, AlertTriangle } from 'lucide-react';
import api from '../services/api';

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [orders, setOrders] = useState([]);
  const [stores, setStores] = useState([]);
  const [partners, setPartners] = useState([]);
  const [tab, setTab] = useState('overview');

  const loadData = () => {
    api.get('/admin/analytics').then((r) => setAnalytics(r.data.analytics));
    api.get('/admin/orders').then((r) => setOrders(r.data.orders || []));
    api.get('/admin/stores').then((r) => setStores(r.data.stores || []));
    api.get('/admin/delivery-partners').then((r) => setPartners(r.data.partners || []));
  };

  useEffect(() => {
    loadData();
  }, []);

  const assignPartner = async (orderId, partnerId) => {
    if (!partnerId) return;
    await api.post(`/admin/orders/${orderId}/assign`, { delivery_partner_id: Number(partnerId) });
    loadData();
  };

  const updateStoreStatus = async (storeId, approval_status) => {
    await api.patch(`/admin/stores/${storeId}/approval`, { approval_status });
    loadData();
  };

  const updatePartnerStatus = async (partnerId, approval_status) => {
    await api.patch(`/admin/delivery-partners/${partnerId}/approval`, { approval_status });
    loadData();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Control Center</h1>
          <p className="text-sm text-gray-500">Platform analytics, orders, stores, and delivery partners</p>
        </div>
        <div className="flex gap-2">
          {['overview', 'orders', 'stores', 'partners'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold capitalize transition ${
                tab === t ? 'bg-fresh-700 text-white' : 'bg-white border text-gray-700 hover:bg-gray-50'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {analytics && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard icon={DollarSign} label="Revenue" value={`₹${analytics.total_revenue}`} />
          <StatCard icon={ShoppingBag} label="Total Orders" value={analytics.total_orders} />
          <StatCard icon={Users} label="Customers" value={analytics.total_customers} />
          <StatCard icon={Store} label="Stores" value={analytics.total_stores} />
          <StatCard icon={Truck} label="Partners" value={analytics.total_delivery_partners} />
          <StatCard icon={AlertTriangle} label="Low Stock" value={analytics.low_stock_products} />
        </div>
      )}

      {tab === 'overview' && analytics && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <h2 className="font-bold text-gray-900 mb-4">Recent Daily Revenue</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.daily_sales}>
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="revenue" fill="#16a34a" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 overflow-x-auto">
          <h2 className="font-bold text-gray-900 mb-4">Manage Orders</h2>
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-500 uppercase border-b">
              <tr>
                <th className="py-2">Order #</th>
                <th>Customer</th>
                <th>Store</th>
                <th>Total</th>
                <th>Status</th>
                <th>Assign Partner</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="py-3 font-semibold">{o.order_number}</td>
                  <td>{o.customer_name}</td>
                  <td>{o.store_name}</td>
                  <td>₹{o.total_amount}</td>
                  <td>
                    <span className="px-2 py-0.5 rounded-full bg-fresh-100 text-fresh-800 text-xs font-semibold">
                      {o.order_status}
                    </span>
                  </td>
                  <td>
                    <select
                      value={o.delivery_partner_id || ''}
                      onChange={(e) => assignPartner(o.id, e.target.value)}
                      className="px-2 py-1 rounded-lg border text-xs"
                    >
                      <option value="">Select Partner</option>
                      {partners
                        .filter((p) => p.approval_status === 'approved')
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'stores' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
          <h2 className="font-bold text-gray-900">Grocery Stores</h2>
          {stores.map((s) => (
            <div key={s.id} className="flex flex-wrap justify-between items-center p-3 border rounded-xl">
              <div>
                <p className="font-bold text-sm">{s.name}</p>
                <p className="text-xs text-gray-500">{s.address}, {s.city} • Status: {s.approval_status}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => updateStoreStatus(s.id, 'approved')}
                  className="px-3 py-1 bg-fresh-700 text-white rounded-lg text-xs font-semibold"
                >
                  Approve
                </button>
                <button
                  onClick={() => updateStoreStatus(s.id, 'rejected')}
                  className="px-3 py-1 bg-red-600 text-white rounded-lg text-xs font-semibold"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'partners' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
          <h2 className="font-bold text-gray-900">Delivery Partners</h2>
          {partners.map((p) => (
            <div key={p.id} className="flex flex-wrap justify-between items-center p-3 border rounded-xl">
              <div>
                <p className="font-bold text-sm">{p.name} ({p.vehicle_type})</p>
                <p className="text-xs text-gray-500">{p.email} • {p.vehicle_number} • {p.approval_status}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => updatePartnerStatus(p.id, 'approved')}
                  className="px-3 py-1 bg-fresh-700 text-white rounded-lg text-xs font-semibold"
                >
                  Approve
                </button>
                <button
                  onClick={() => updatePartnerStatus(p.id, 'rejected')}
                  className="px-3 py-1 bg-red-600 text-white rounded-lg text-xs font-semibold"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-4">
      <div className="flex items-center justify-between text-gray-500 text-xs mb-1">
        <span>{label}</span>
        <Icon className="w-4 h-4 text-fresh-600" />
      </div>
      <p className="text-xl font-extrabold text-gray-900">{value}</p>
    </div>
  );
}
