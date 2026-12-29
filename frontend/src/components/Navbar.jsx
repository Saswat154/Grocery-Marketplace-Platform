import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBasket, Leaf, ShoppingCart, Bell, User, LogOut, MapPin, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import api from '../services/api';
import { getSocket } from '../services/socket';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { itemCount, selectedStore } = useCart();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    api
      .get('/notifications')
      .then((res) => setNotifications(res.data.notifications || []))
      .catch(() => {});

    const socket = getSocket();
    if (socket) {
      socket.on('notification', (notif) => {
        setNotifications((prev) => [{ ...notif, is_read: 0, id: Date.now() }, ...prev]);
      });
      return () => socket.off('notification');
    }
  }, [user]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
    } catch {
      // ignore
    }
  };

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'store_manager'
      ? '/store-manager'
      : user?.role === 'delivery_partner'
      ? '/delivery'
      : '/orders';

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-fresh-600 text-white flex items-center justify-center relative">
            <ShoppingBasket className="w-5 h-5" />
            <Leaf className="w-3.5 h-3.5 absolute -top-1 -right-1 text-fresh-200 fill-fresh-500" />
          </div>
          <div>
            <span className="text-xl font-extrabold tracking-tight text-fresh-800">FRESH</span>
            <span className="text-xl font-extrabold tracking-tight text-fresh-600">MART</span>
          </div>
        </Link>

        {selectedStore && (
          <div className="hidden md:flex items-center gap-1.5 text-sm text-gray-600 bg-fresh-50 px-3 py-1.5 rounded-full border border-fresh-200">
            <MapPin className="w-4 h-4 text-fresh-600 shrink-0" />
            <span className="truncate max-w-[200px] font-medium text-fresh-900">
              {selectedStore.name}
            </span>
          </div>
        )}

        <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-gray-700">
          <Link to="/" className="hover:text-fresh-600 transition">Home</Link>
          <Link to="/stores" className="hover:text-fresh-600 transition">Stores</Link>
          {user && (
            <Link to={dashboardPath} className="hover:text-fresh-600 transition">
              {user.role === 'customer' ? 'My Orders' : 'Dashboard'}
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {user && (
            <div className="relative">
              <button
                onClick={() => {
                  setShowNotifs(!showNotifs);
                  if (!showNotifs && unreadCount > 0) markAllRead();
                }}
                className="p-2 rounded-full hover:bg-gray-100 relative text-gray-700"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full" />
                )}
              </button>
              {showNotifs && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-200 p-3 z-50 max-h-96 overflow-y-auto">
                  <div className="flex justify-between items-center pb-2 border-b mb-2">
                    <span className="font-semibold text-sm">Notifications</span>
                    <button onClick={() => setShowNotifs(false)} className="text-xs text-gray-500">
                      Close
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-gray-500 py-4 text-center">No notifications yet</p>
                  ) : (
                    notifications.slice(0, 8).map((n) => (
                      <div key={n.id} className="py-2 border-b last:border-0 text-xs">
                        <p className="font-semibold text-gray-800">{n.title}</p>
                        <p className="text-gray-600">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {(!user || user.role === 'customer') && (
            <Link
              to="/cart"
              className="flex items-center gap-2 bg-fresh-700 hover:bg-fresh-800 text-white px-3.5 py-2 rounded-xl text-sm font-semibold transition"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Cart</span>
              {itemCount > 0 && (
                <span className="bg-white text-fresh-800 text-xs font-bold px-1.5 py-0.5 rounded-full">
                  {itemCount}
                </span>
              )}
            </Link>
          )}

          {user ? (
            <div className="hidden md:flex items-center gap-2">
              <span className="text-sm font-medium text-gray-700 flex items-center gap-1">
                <User className="w-4 h-4 text-fresh-600" />
                {user.name.split(' ')[0]}
              </span>
              <button
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="p-2 text-gray-500 hover:text-red-600 rounded-lg hover:bg-red-50 transition"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="hidden md:inline-flex items-center px-4 py-2 rounded-xl border border-fresh-600 text-fresh-700 hover:bg-fresh-50 text-sm font-semibold transition"
            >
              Login
            </Link>
          )}

          <button
            className="md:hidden p-2 rounded-lg hover:bg-gray-100"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-gray-200 px-4 py-3 space-y-2 text-sm">
          <Link to="/" onClick={() => setMobileOpen(false)} className="block py-1.5 font-medium">Home</Link>
          <Link to="/stores" onClick={() => setMobileOpen(false)} className="block py-1.5 font-medium">Stores</Link>
          {user ? (
            <>
              <Link to={dashboardPath} onClick={() => setMobileOpen(false)} className="block py-1.5 font-medium">
                {user.role === 'customer' ? 'My Orders' : 'Dashboard'}
              </Link>
              <button
                onClick={() => {
                  logout();
                  setMobileOpen(false);
                  navigate('/login');
                }}
                className="block py-1.5 text-red-600 font-medium"
              >
                Logout
              </button>
            </>
          ) : (
            <Link to="/login" onClick={() => setMobileOpen(false)} className="block py-1.5 text-fresh-700 font-semibold">
              Login / Register
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
