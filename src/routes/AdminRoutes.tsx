import React from 'react';
import { Navigate, Route } from 'react-router-dom';
import { ProtectedAdminRoute } from './ProtectedAdminRoute';
import { AdminLoginPage } from '../pages/admin/AdminLoginPage';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { AdminShopSettingsPage } from '../pages/admin/AdminShopSettingsPage';
import { AdminBrandingPage } from '../pages/admin/AdminBrandingPage';
import { AdminHomepagePage } from '../pages/admin/AdminHomepagePage';
import { AdminCategoriesPage } from '../pages/admin/AdminCategoriesPage';
import { AdminProductsPage } from '../pages/admin/AdminProductsPage';
import { AdminProductFormPage } from '../pages/admin/AdminProductFormPage';
import { AdminImagesPage } from '../pages/admin/AdminImagesPage';
import { AdminInventoryPage } from '../pages/admin/AdminInventoryPage';
import { AdminOrdersPage } from '../pages/admin/AdminOrdersPage';
import { AdminOrderDetailPage } from '../pages/admin/AdminOrderDetailPage';
import { AdminCustomersPage } from '../pages/admin/AdminCustomersPage';
import { AdminMessagesPage } from '../pages/admin/AdminMessagesPage';
import { AdminOffersPage } from '../pages/admin/AdminOffersPage';
import { AdminDeliveryPage } from '../pages/admin/AdminDeliveryPage';
import { AdminReportsPage } from '../pages/admin/AdminReportsPage';
import { AdminSecurityPage } from '../pages/admin/AdminSecurityPage';

export const adminRouteElements: React.ReactElement[] = [
  <Route key="admin-login" path="/admin/login" element={<AdminLoginPage />} />,
  <Route key="admin-protected" element={<ProtectedAdminRoute />}>
    <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
    <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
    <Route path="/admin/settings" element={<AdminShopSettingsPage />} />
    <Route path="/admin/branding" element={<AdminBrandingPage />} />
    <Route path="/admin/homepage" element={<AdminHomepagePage />} />
    <Route path="/admin/categories" element={<AdminCategoriesPage />} />
    <Route path="/admin/products" element={<AdminProductsPage />} />
    <Route path="/admin/products/add" element={<AdminProductFormPage />} />
    <Route path="/admin/products/edit/:id" element={<AdminProductFormPage />} />
    <Route path="/admin/images" element={<AdminImagesPage />} />
    <Route path="/admin/inventory" element={<AdminInventoryPage />} />
    <Route path="/admin/orders" element={<AdminOrdersPage />} />
    <Route path="/admin/orders/:id" element={<AdminOrderDetailPage />} />
    <Route path="/admin/customers" element={<AdminCustomersPage />} />
    <Route path="/admin/messages" element={<AdminMessagesPage />} />
    <Route path="/admin/offers" element={<AdminOffersPage />} />
    <Route path="/admin/delivery" element={<AdminDeliveryPage />} />
    <Route path="/admin/reports" element={<AdminReportsPage />} />
    <Route path="/admin/security" element={<AdminSecurityPage />} />
  </Route>,
];
