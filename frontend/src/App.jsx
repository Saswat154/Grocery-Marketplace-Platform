import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './customer/HomePage';
import StoresPage from './customer/StoresPage';
import CartCheckoutPage from './customer/CartCheckoutPage';
import OrdersPage from './customer/OrdersPage';
import TrackOrderPage from './customer/TrackOrderPage';
import LoginPage from './pages/LoginPage';
import AdminDashboard from './admin/AdminDashboard';
import StoreManagerDashboard from './store-manager/StoreManagerDashboard';
import DeliveryDashboard from './delivery/DeliveryDashboard';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Navbar />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/stores" element={<StoresPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/cart"
              element={
                <ProtectedRoute roles={['customer']}>
                  <CartCheckoutPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/orders"
              element={
                <ProtectedRoute roles={['customer']}>
                  <OrdersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/track/:orderId"
              element={
                <ProtectedRoute roles={['customer', 'admin', 'delivery_partner']}>
                  <TrackOrderPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/store-manager"
              element={
                <ProtectedRoute roles={['store_manager']}>
                  <StoreManagerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/delivery"
              element={
                <ProtectedRoute roles={['delivery_partner']}>
                  <DeliveryDashboard />
                </ProtectedRoute>
              }
            />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
