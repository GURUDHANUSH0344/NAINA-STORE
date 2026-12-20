import React from 'react';
import { Route } from 'react-router-dom';
import { HomePage } from '../pages/customer/HomePage';
import { CategoriesPage } from '../pages/customer/CategoriesPage';
import { ProductsPage } from '../pages/customer/ProductsPage';
import { ProductDetailPage } from '../pages/customer/ProductDetailPage';
import { CartPage } from '../pages/customer/CartPage';
import { CheckoutPage } from '../pages/customer/CheckoutPage';
import { OrderSuccessPage } from '../pages/customer/OrderSuccessPage';
import { MyOrdersPage } from '../pages/customer/MyOrdersPage';
import { OrderDetailPage } from '../pages/customer/OrderDetailPage';
import { ContactPage } from '../pages/customer/ContactPage';
import { PolicyPage } from '../pages/customer/PolicyPage';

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
