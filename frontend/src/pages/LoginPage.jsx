import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingBasket, Leaf } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'customer',
    vehicle_type: 'motorcycle',
    vehicle_number: '',
    license_number: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const redirectByRole = (role) => {
    if (role === 'admin') navigate('/admin');
    else if (role === 'store_manager') navigate('/store-manager');
    else if (role === 'delivery_partner') navigate('/delivery');
    else navigate('/');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = isRegister
        ? await register(form)
        : await login(form.email, form.password);
      redirectByRole(user.role);
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (email) => {
    setError('');
    setLoading(true);
    try {
      const user = await login(email, 'Password@123');
      redirectByRole(user.role);
    } catch (err) {
      setError(err.response?.data?.message || 'Quick login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-10 bg-gray-50">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className="w-10 h-10 rounded-xl bg-fresh-600 text-white flex items-center justify-center relative">
            <ShoppingBasket className="w-5 h-5" />
            <Leaf className="w-3.5 h-3.5 absolute -top-1 -right-1 text-fresh-200 fill-fresh-500" />
          </div>
          <span className="text-2xl font-extrabold text-fresh-800">FRESHMART</span>
        </div>

        <h2 className="text-xl font-bold text-center text-gray-900 mb-1">
          {isRegister ? 'Create your account' : 'Welcome back'}
        </h2>
        <p className="text-sm text-gray-500 text-center mb-6">
          {isRegister ? 'Join FreshMart for 20-minute grocery delivery' : 'Sign in to continue'}
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <>
              <input
                type="text"
                placeholder="Full Name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-fresh-500 outline-none text-sm"
              />
              <input
                type="tel"
                placeholder="Phone Number"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-fresh-500 outline-none text-sm"
              />
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-fresh-500 outline-none text-sm"
              >
                <option value="customer">Customer</option>
                <option value="delivery_partner">Delivery Partner</option>
              </select>
              {form.role === 'delivery_partner' && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Vehicle No."
                    required
                    value={form.vehicle_number}
                    onChange={(e) => setForm({ ...form, vehicle_number: e.target.value })}
                    className="px-3 py-2 rounded-xl border border-gray-300 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="License No."
                    required
                    value={form.license_number}
                    onChange={(e) => setForm({ ...form, license_number: e.target.value })}
                    className="px-3 py-2 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
              )}
            </>
          )}

          <input
            type="email"
            placeholder="Email Address"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-fresh-500 outline-none text-sm"
          />
          <input
            type="password"
            placeholder="Password"
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-fresh-500 outline-none text-sm"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-fresh-700 hover:bg-fresh-800 text-white font-semibold text-sm transition disabled:opacity-50"
          >
            {loading ? 'Please wait...' : isRegister ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <div className="mt-4 text-center text-sm">
          <button
            onClick={() => setIsRegister(!isRegister)}
            className="text-fresh-700 font-semibold hover:underline"
          >
            {isRegister ? 'Already have an account? Sign In' : "Don't have an account? Register"}
          </button>
        </div>

        {!isRegister && (
          <div className="mt-6 pt-5 border-t border-gray-200">
            <p className="text-xs text-gray-500 text-center mb-2">Quick Dev Login (Password@123)</p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={() => quickLogin('customer@freshmart.com')}
                className="py-1.5 px-2 rounded-lg bg-fresh-50 text-fresh-800 hover:bg-fresh-100 font-medium"
              >
                Customer
              </button>
              <button
                onClick={() => quickLogin('admin@freshmart.com')}
                className="py-1.5 px-2 rounded-lg bg-gray-100 text-gray-800 hover:bg-gray-200 font-medium"
              >
                Admin
              </button>
              <button
                onClick={() => quickLogin('manager1@freshmart.com')}
                className="py-1.5 px-2 rounded-lg bg-blue-50 text-blue-800 hover:bg-blue-100 font-medium"
              >
                Store Manager
              </button>
              <button
                onClick={() => quickLogin('driver1@freshmart.com')}
                className="py-1.5 px-2 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 font-medium"
              >
                Delivery Partner
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
