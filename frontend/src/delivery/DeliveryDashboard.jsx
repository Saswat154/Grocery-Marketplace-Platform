import React, { useState, useEffect, useRef } from 'react';
import { Navigation, CheckCircle2, Power } from 'lucide-react';
import api from '../services/api';

export default function DeliveryDashboard() {
  const [assignments, setAssignments] = useState([]);
  const [isOnline, setIsOnline] = useState(true);
  const [sharingOrderId, setSharingOrderId] = useState(null);
  const [demoGps, setDemoGps] = useState(false);
  const watchIdRef = useRef(null);
  const demoTimerRef = useRef(null);

  const loadAssignments = () => {
    api.get('/delivery/assignments').then((r) => setAssignments(r.data.assignments || []));
  };

  useEffect(() => {
    loadAssignments();
    return () => {
      if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current);
      if (demoTimerRef.current) clearInterval(demoTimerRef.current);
    };
  }, []);

  const toggleOnline = async () => {
    const next = !isOnline;
    await api.patch('/delivery/status', { is_online: next });
    setIsOnline(next);
  };

  const respond = async (orderId, action) => {
    await api.post(`/delivery/assignments/${orderId}/respond`, { action });
    loadAssignments();
  };

  const startGpsSharing = (orderId, startLat, startLng) => {
    setSharingOrderId(orderId);
    if (demoGps) {
      let lat = Number(startLat) || 12.975;
      let lng = Number(startLng) || 77.638;
      demoTimerRef.current = setInterval(() => {
        lat += 0.0003;
        lng += 0.0002;
        api.post('/tracking/location', { order_id: orderId, latitude: lat, longitude: lng, speed_kmh: 25 });
      }, 3000);
      return;
    }

    if ('geolocation' in navigator) {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          api.post('/tracking/location', {
            order_id: orderId,
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            speed_kmh: pos.coords.speed ? pos.coords.speed * 3.6 : 20,
          });
        },
        (err) => console.error('GPS error:', err.message),
        { enableHighAccuracy: true, maximumAge: 3000 }
      );
    }
  };

  const startDelivery = async (a) => {
    await api.post(`/delivery/assignments/${a.order_id}/start`);
    startGpsSharing(a.order_id, a.store_lat, a.store_lng);
    loadAssignments();
  };

  const completeDelivery = async (orderId) => {
    if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current);
    if (demoTimerRef.current) clearInterval(demoTimerRef.current);
    setSharingOrderId(null);
    await api.post(`/delivery/assignments/${orderId}/complete`);
    loadAssignments();
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Delivery Partner Dashboard</h1>
          <p className="text-sm text-gray-500">Manage assignments and share live GPS location</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs bg-white px-3 py-2 rounded-xl border cursor-pointer">
            <input type="checkbox" checked={demoGps} onChange={(e) => setDemoGps(e.target.checked)} />
            Demo GPS Mode (Local Test)
          </label>
          <button
            onClick={toggleOnline}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold ${
              isOnline ? 'bg-fresh-700 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            <Power className="w-4 h-4" />
            {isOnline ? 'Online' : 'Offline'}
          </button>
        </div>
      </div>

      {sharingOrderId && (
        <div className="p-3 bg-fresh-50 border border-fresh-300 rounded-xl text-sm text-fresh-900 flex items-center gap-2">
          <Navigation className="w-4 h-4 text-fresh-600 animate-pulse" />
          Live GPS location sharing active for Order #{sharingOrderId}
        </div>
      )}

      <div className="space-y-4">
        {assignments.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center border text-gray-500">
            No delivery assignments yet.
          </div>
        ) : (
          assignments.map((a) => (
            <div key={a.assignment_id} className="bg-white rounded-2xl border p-5 space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-bold text-gray-900">{a.order_number} • ₹{a.total_amount} ({a.payment_method.toUpperCase()})</p>
                  <p className="text-xs text-gray-500">Pickup: {a.store_name} ({a.store_address})</p>
                  <p className="text-xs text-gray-600 mt-1">
                    Drop: {a.customer_name} ({a.customer_phone}) — {a.address_line1}, {a.city}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-fresh-100 text-fresh-800 text-xs font-bold">
                  {a.assignment_status}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t">
                {a.assignment_status === 'assigned' && (
                  <>
                    <button
                      onClick={() => respond(a.order_id, 'accepted')}
                      className="px-4 py-2 bg-fresh-700 text-white rounded-xl text-xs font-semibold"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => respond(a.order_id, 'rejected')}
                      className="px-4 py-2 bg-red-600 text-white rounded-xl text-xs font-semibold"
                    >
                      Reject
                    </button>
                  </>
                )}
                {a.assignment_status === 'accepted' && (
                  <button
                    onClick={() => startDelivery(a)}
                    className="px-4 py-2 bg-fresh-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1"
                  >
                    <Navigation className="w-3.5 h-3.5" /> Start Delivery &amp; Share GPS
                  </button>
                )}
                {a.assignment_status === 'picked_up' && (
                  <button
                    onClick={() => completeDelivery(a.order_id)}
                    className="px-4 py-2 bg-gray-900 text-white rounded-xl text-xs font-semibold flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Complete Delivery
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
