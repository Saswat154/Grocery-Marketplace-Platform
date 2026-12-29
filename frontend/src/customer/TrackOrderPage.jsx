import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Navigation, Clock, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { getSocket } from '../services/socket';
import LiveMap from '../components/LiveMap';

const STATUS_STEPS = [
  'Order Placed',
  'Order Confirmed',
  'Preparing',
  'Ready for Pickup',
  'Delivery Partner Assigned',
  'Out for Delivery',
  'Delivered',
];

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function TrackOrderPage() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [driverLoc, setDriverLoc] = useState(null);

  useEffect(() => {
    api.get(`/tracking/order/${orderId}`).then((res) => {
      setOrder(res.data.order);
      if (res.data.current_location) {
        setDriverLoc(res.data.current_location);
      }
    });

    const socket = getSocket();
    if (socket) {
      socket.emit('join_order_room', orderId);
      socket.on('location_update', (data) => {
        if (String(data.orderId) === String(orderId)) {
          setDriverLoc({ latitude: data.latitude, longitude: data.longitude });
        }
      });
      socket.on('order_status_updated', (data) => {
        if (String(data.orderId) === String(orderId)) {
          setOrder((prev) => (prev ? { ...prev, order_status: data.order_status } : prev));
        }
      });
      return () => {
        socket.emit('leave_order_room', orderId);
        socket.off('location_update');
        socket.off('order_status_updated');
      };
    }
  }, [orderId]);

  if (!order) {
    return <div className="p-10 text-center text-gray-500">Loading tracking details...</div>;
  }

  const currentIdx = STATUS_STEPS.indexOf(order.order_status);
  const distanceKm =
    driverLoc && order.dest_lat && order.dest_lng
      ? haversineKm(driverLoc.latitude, driverLoc.longitude, order.dest_lat, order.dest_lng)
      : null;
  const etaMins = distanceKm !== null ? Math.max(2, Math.round((distanceKm / 25) * 60)) : null;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Tracking {order.order_number}</h1>
            <p className="text-xs text-gray-500">{order.store_name} → {order.address_line1}</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-fresh-100 text-fresh-800 text-xs font-bold">
            {order.order_status}
          </span>
        </div>

        {/* Progress Timeline */}
        <div className="grid grid-cols-2 sm:grid-cols-7 gap-2 text-center text-[11px] mb-4">
          {STATUS_STEPS.map((step, idx) => {
            const done = idx <= currentIdx;
            return (
              <div
                key={step}
                className={`p-2 rounded-xl border ${
                  done ? 'bg-fresh-50 border-fresh-500 text-fresh-900 font-semibold' : 'bg-gray-50 text-gray-400'
                }`}
              >
                <CheckCircle2 className={`w-4 h-4 mx-auto mb-1 ${done ? 'text-fresh-600' : 'text-gray-300'}`} />
                {step}
              </div>
            );
          })}
        </div>

        {distanceKm !== null && (
          <div className="flex flex-wrap gap-4 text-sm bg-fresh-50 p-3 rounded-xl border border-fresh-200">
            <span className="flex items-center gap-1.5 font-semibold text-fresh-900">
              <Navigation className="w-4 h-4 text-fresh-600" /> Remaining: {distanceKm.toFixed(2)} km
            </span>
            <span className="flex items-center gap-1.5 font-semibold text-fresh-900">
              <Clock className="w-4 h-4 text-fresh-600" /> Estimated Arrival: ~{etaMins} mins (Estimate)
            </span>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-3 h-[420px]">
        <LiveMap
          storeLat={Number(order.store_lat)}
          storeLng={Number(order.store_lng)}
          destLat={Number(order.dest_lat)}
          destLng={Number(order.dest_lng)}
          driverLat={driverLoc ? Number(driverLoc.latitude) : null}
          driverLng={driverLoc ? Number(driverLoc.longitude) : null}
        />
      </div>
    </div>
  );
}
