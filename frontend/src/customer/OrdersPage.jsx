import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, MapPin, XCircle } from 'lucide-react';
import api from '../services/api';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);

  const fetchOrders = () => {
    api.get('/orders/my').then((r) => setOrders(r.data.orders || []));
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleCancel = async (id) => {
    try {
      await api.post(`/orders/${id}/cancel`, { reason: 'Customer requested cancellation' });
      fetchOrders();
    } catch (err) {
      alert(err.response?.data?.message || 'Cannot cancel order');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Orders</h1>

      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border text-gray-500">
          You have not placed any orders yet.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <div key={o.id} className="bg-white rounded-2xl border border-gray-200 p-5">
              <div className="flex flex-wrap justify-between items-start gap-3 mb-3">
                <div>
                  <p className="font-bold text-gray-900 flex items-center gap-2">
                    <Package className="w-4 h-4 text-fresh-600" /> {o.order_number}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {o.store_name} • {new Date(o.created_at).toLocaleString()}
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-fresh-100 text-fresh-800">
                  {o.order_status}
                </span>
              </div>

              <div className="flex flex-wrap justify-between items-center gap-3 text-sm border-t pt-3">
                <div>
                  <span className="font-bold text-gray-900">₹{o.total_amount}</span>
                  <span className="text-xs text-gray-500 ml-2 uppercase">
                    ({o.payment_method} • {o.payment_status})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {['Order Placed', 'Order Confirmed'].includes(o.order_status) && (
                    <button
                      onClick={() => handleCancel(o.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Cancel
                    </button>
                  )}
                  <Link
                    to={`/track/${o.id}`}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-fresh-700 text-white text-xs font-semibold hover:bg-fresh-800"
                  >
                    <MapPin className="w-3.5 h-3.5" /> Track Order
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
