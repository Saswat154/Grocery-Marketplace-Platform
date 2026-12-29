import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, Tag, MapPin, CreditCard, Banknote, ShieldCheck } from 'lucide-react';
import api from '../services/api';
import { useCart } from '../context/CartContext';

export default function CartCheckoutPage() {
  const { cart, updateQuantity, removeItem, fetchCart } = useCart();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [showAddAddr, setShowAddAddr] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    address_line1: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560008',
  });

  const [couponCode, setCouponCode] = useState('');
  const [couponResult, setCouponResult] = useState(null);
  const [couponError, setCouponError] = useState('');

  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [upiId, setUpiId] = useState('customer@okaxis');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  const loadAddresses = async () => {
    try {
      const res = await api.get('/customers/addresses');
      const list = res.data.addresses || [];
      setAddresses(list);
      if (list.length > 0 && !selectedAddressId) {
        setSelectedAddressId(list[0].id);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAddresses();
  }, []);

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/customers/addresses', { ...newAddr, is_default: 1 });
      await loadAddresses();
      setSelectedAddressId(res.data.id);
      setShowAddAddr(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add address');
    }
  };

  const handleApplyCoupon = async () => {
    setCouponError('');
    try {
      const res = await api.post('/coupons/validate', {
        code: couponCode,
        subtotal: cart.subtotal,
      });
      setCouponResult(res.data.coupon);
    } catch (err) {
      setCouponResult(null);
      setCouponError(err.response?.data?.message || 'Invalid coupon');
    }
  };

  const deliveryFee = cart.subtotal >= 499 ? 0 : 25;
  const discount = couponResult ? couponResult.discount_amount : 0;
  const total = Math.max(0, cart.subtotal - discount + deliveryFee);

  const handlePlaceOrder = async (demoOutcome = 'success') => {
    if (!selectedAddressId) {
      setError('Please select a delivery address');
      return;
    }
    setError('');
    setPlacing(true);
    try {
      const orderRes = await api.post('/orders', {
        address_id: selectedAddressId,
        payment_method: paymentMethod,
        coupon_code: couponResult?.code || undefined,
      });
      const order = orderRes.data.order;

      if (paymentMethod === 'demo_upi') {
        await api.post('/payments/demo-upi', {
          order_id: order.id,
          upi_id: upiId,
          outcome: demoOutcome,
        });
      }

      await fetchCart();
      navigate(`/orders`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to place order');
    } finally {
      setPlacing(false);
    }
  };

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Your cart is empty</h2>
        <p className="text-gray-500 text-sm mb-6">Add fresh groceries from our stores to get started.</p>
        <button
          onClick={() => navigate('/')}
          className="px-6 py-2.5 bg-fresh-700 text-white rounded-xl font-semibold text-sm hover:bg-fresh-800"
        >
          Browse Products
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 grid lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        {/* Cart Items */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Shopping Cart ({cart.items.length} items)</h2>
          <div className="divide-y">
            {cart.items.map((item) => {
              const price = Number(item.discount_price ?? item.price);
              return (
                <div key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <img src={item.image_url} alt={item.name} className="w-14 h-14 rounded-xl object-cover" />
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{item.name}</p>
                      <p className="text-xs text-gray-500">{item.unit} • ₹{price}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center border border-gray-300 rounded-xl">
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="p-1.5 hover:bg-gray-100 rounded-l-xl"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-sm font-semibold">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="p-1.5 hover:bg-gray-100 rounded-r-xl"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Delivery Address */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-fresh-600" /> Delivery Address
            </h2>
            <button
              onClick={() => setShowAddAddr(!showAddAddr)}
              className="text-sm text-fresh-700 font-semibold hover:underline"
            >
              + Add New
            </button>
          </div>

          {showAddAddr && (
            <form onSubmit={handleAddAddress} className="mb-4 p-4 bg-gray-50 rounded-xl space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Label (Home/Office)"
                  value={newAddr.label}
                  onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
                  className="px-3 py-2 rounded-lg border text-sm"
                  required
                />
                <input
                  type="text"
                  placeholder="Pincode"
                  value={newAddr.pincode}
                  onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                  className="px-3 py-2 rounded-lg border text-sm"
                  required
                />
              </div>
              <input
                type="text"
                placeholder="Street Address"
                value={newAddr.address_line1}
                onChange={(e) => setNewAddr({ ...newAddr, address_line1: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border text-sm"
                required
              />
              <button type="submit" className="px-4 py-2 bg-fresh-700 text-white rounded-lg text-sm font-semibold">
                Save Address
              </button>
            </form>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            {addresses.map((addr) => (
              <label
                key={addr.id}
                className={`p-3 rounded-xl border cursor-pointer text-sm ${
                  Number(selectedAddressId) === addr.id
                    ? 'border-fresh-600 bg-fresh-50'
                    : 'border-gray-200'
                }`}
              >
                <input
                  type="radio"
                  name="address"
                  checked={Number(selectedAddressId) === addr.id}
                  onChange={() => setSelectedAddressId(addr.id)}
                  className="mr-2 accent-fresh-600"
                />
                <span className="font-semibold">{addr.label}</span>
                <p className="text-xs text-gray-600 mt-1">
                  {addr.address_line1}, {addr.city} - {addr.pincode}
                </p>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Summary & Payment */}
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
          <h2 className="text-lg font-bold text-gray-900">Order Summary</h2>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Coupon (e.g. FRESH10)"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl border border-gray-300 text-sm"
            />
            <button
              onClick={handleApplyCoupon}
              className="px-3.5 py-2 bg-gray-900 text-white rounded-xl text-xs font-semibold flex items-center gap-1"
            >
              <Tag className="w-3.5 h-3.5" /> Apply
            </button>
          </div>
          {couponError && <p className="text-xs text-red-600">{couponError}</p>}
          {couponResult && (
            <p className="text-xs text-fresh-700 font-semibold">
              Coupon {couponResult.code} applied! Saved ₹{couponResult.discount_amount}
            </p>
          )}

          <div className="space-y-2 text-sm border-t pt-3">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span>₹{cart.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Delivery Fee</span>
              <span>{deliveryFee === 0 ? 'FREE' : `₹${deliveryFee.toFixed(2)}`}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-fresh-700 font-medium">
                <span>Discount</span>
                <span>-₹{discount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between font-extrabold text-base border-t pt-2">
              <span>Total</span>
              <span>₹{total.toFixed(2)}</span>
            </div>
          </div>

          <div className="border-t pt-3 space-y-2">
            <p className="text-sm font-bold text-gray-900">Payment Method</p>
            <label className="flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer text-sm">
              <input
                type="radio"
                name="pay"
                checked={paymentMethod === 'cod'}
                onChange={() => setPaymentMethod('cod')}
                className="accent-fresh-600"
              />
              <Banknote className="w-4 h-4 text-fresh-600" />
              <span>Cash on Delivery (COD)</span>
            </label>
            <label className="flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer text-sm">
              <input
                type="radio"
                name="pay"
                checked={paymentMethod === 'demo_upi'}
                onChange={() => setPaymentMethod('demo_upi')}
                className="accent-fresh-600"
              />
              <CreditCard className="w-4 h-4 text-fresh-600" />
              <span>Demo UPI Payment (Simulation)</span>
            </label>

            {paymentMethod === 'demo_upi' && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-2 text-xs">
                <p className="font-semibold text-amber-900 flex items-center gap-1">
                  <ShieldCheck className="w-4 h-4" /> Simulated UPI Checkout (No real money)
                </p>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="Enter Demo UPI ID"
                  className="w-full px-3 py-1.5 rounded-lg border bg-white text-xs"
                />
              </div>
            )}
          </div>

          {error && <p className="text-xs text-red-600">{error}</p>}

          {paymentMethod === 'cod' ? (
            <button
              onClick={() => handlePlaceOrder()}
              disabled={placing}
              className="w-full py-3 rounded-xl bg-fresh-700 hover:bg-fresh-800 text-white font-bold text-sm transition disabled:opacity-50"
            >
              {placing ? 'Placing Order...' : `Place COD Order • ₹${total.toFixed(2)}`}
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handlePlaceOrder('success')}
                disabled={placing}
                className="py-2.5 rounded-xl bg-fresh-700 hover:bg-fresh-800 text-white font-bold text-xs transition"
              >
                Simulate Success
              </button>
              <button
                onClick={() => handlePlaceOrder('failed')}
                disabled={placing}
                className="py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition"
              >
                Simulate Failure
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
