import React, { lazy } from 'react';
import { Route } from 'react-router-dom';
import { HomePage } from '../pages/customer/HomePage';

const CategoriesPage = lazy(() =>
  import('../pages/customer/CategoriesPage').then((m) => ({ default: m.CategoriesPage }))
);
const ProductsPage = lazy(() =>
  import('../pages/customer/ProductsPage').then((m) => ({ default: m.ProductsPage }))
);
const ProductDetailPage = lazy(() =>
  import('../pages/customer/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const CartPage = lazy(() =>
  import('../pages/customer/CartPage').then((m) => ({ default: m.CartPage }))
);
const CheckoutPage = lazy(() =>
  import('../pages/customer/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const OrderSuccessPage = lazy(() =>
  import('../pages/customer/OrderSuccessPage').then((m) => ({ default: m.OrderSuccessPage }))
);
const MyOrdersPage = lazy(() =>
  import('../pages/customer/MyOrdersPage').then((m) => ({ default: m.MyOrdersPage }))
);
const OrderDetailPage = lazy(() =>
  import('../pages/customer/OrderDetailPage').then((m) => ({ default: m.OrderDetailPage }))
);
const ContactPage = lazy(() =>
  import('../pages/customer/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const PolicyPage = lazy(() =>
  import('../pages/customer/PolicyPage').then((m) => ({ default: m.PolicyPage }))
);

export const customerRouteElements: React.ReactElement[] = [
  <Route key="home" path="/" element={<HomePage />} />,
  <Route key="categories" path="/categories" element={<CategoriesPage />} />,
  <Route key="category-slug" path="/category/:slug" element={<ProductsPage />} />,
  <Route key="products" path="/products" element={<ProductsPage />} />,
  <Route key="search" path="/search" element={<ProductsPage />} />,
  <Route key="product-slug" path="/product/:slug" element={<ProductDetailPage />} />,
  <Route key="cart" path="/cart" element={<CartPage />} />,
  <Route key="checkout" path="/checkout" element={<CheckoutPage />} />,
  <Route key="order-success" path="/order-success/:id" element={<OrderSuccessPage />} />,
  <Route key="my-orders" path="/my-orders" element={<MyOrdersPage />} />,
  <Route key="order-detail" path="/order/:id" element={<OrderDetailPage />} />,
  <Route key="contact" path="/contact" element={<ContactPage />} />,
  <Route key="privacy" path="/privacy-policy" element={<PolicyPage type="privacy" />} />,
  <Route key="terms" path="/terms" element={<PolicyPage type="terms" />} />,
];
