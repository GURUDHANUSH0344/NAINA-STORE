import React, { lazy } from 'react';
import { Navigate, Route } from 'react-router-dom';
import { ProtectedAdminRoute } from './ProtectedAdminRoute';

const AdminLoginPage = lazy(() =>
  import('../pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminDashboardPage = lazy(() =>
  import('../pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminShopSettingsPage = lazy(() =>
  import('../pages/admin/AdminShopSettingsPage').then((m) => ({
    default: m.AdminShopSettingsPage,
  }))
);
const AdminBrandingPage = lazy(() =>
  import('../pages/admin/AdminBrandingPage').then((m) => ({ default: m.AdminBrandingPage }))
);
const AdminHomepagePage = lazy(() =>
  import('../pages/admin/AdminHomepagePage').then((m) => ({ default: m.AdminHomepagePage }))
);
const AdminCategoriesPage = lazy(() =>
  import('../pages/admin/AdminCategoriesPage').then((m) => ({ default: m.AdminCategoriesPage }))
);
const AdminProductsPage = lazy(() =>
  import('../pages/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage }))
);
const AdminProductFormPage = lazy(() =>
  import('../pages/admin/AdminProductFormPage').then((m) => ({
    default: m.AdminProductFormPage,
  }))
);
const AdminImagesPage = lazy(() =>
  import('../pages/admin/AdminImagesPage').then((m) => ({ default: m.AdminImagesPage }))
);
const AdminInventoryPage = lazy(() =>
  import('../pages/admin/AdminInventoryPage').then((m) => ({ default: m.AdminInventoryPage }))
);
const AdminOrdersPage = lazy(() =>
  import('../pages/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage }))
);
const AdminOrderDetailPage = lazy(() =>
  import('../pages/admin/AdminOrderDetailPage').then((m) => ({
    default: m.AdminOrderDetailPage,
  }))
);
const AdminCustomersPage = lazy(() =>
  import('../pages/admin/AdminCustomersPage').then((m) => ({ default: m.AdminCustomersPage }))
);
const AdminMessagesPage = lazy(() =>
  import('../pages/admin/AdminMessagesPage').then((m) => ({ default: m.AdminMessagesPage }))
);
const AdminOffersPage = lazy(() =>
  import('../pages/admin/AdminOffersPage').then((m) => ({ default: m.AdminOffersPage }))
);
const AdminDeliveryPage = lazy(() =>
  import('../pages/admin/AdminDeliveryPage').then((m) => ({ default: m.AdminDeliveryPage }))
);
const AdminReportsPage = lazy(() =>
  import('../pages/admin/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage }))
);
const AdminSecurityPage = lazy(() =>
  import('../pages/admin/AdminSecurityPage').then((m) => ({ default: m.AdminSecurityPage }))
);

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
