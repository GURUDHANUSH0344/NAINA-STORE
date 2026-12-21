import React from 'react';
import { useTranslation } from 'react-i18next';
import type { OrderStatus, PaymentStatus } from '../../types';

const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  Pending: 'bg-amber-100 text-amber-800 border-amber-200',
  Confirmed: 'bg-blue-100 text-blue-800 border-blue-200',
  Preparing: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  'Out for Delivery': 'bg-purple-100 text-purple-800 border-purple-200',
  Delivered: 'bg-[#DCE8D9] text-[#234B36] border-[#234B36]/20',
  Cancelled: 'bg-red-100 text-red-800 border-red-200',
};

const PAYMENT_STATUS_STYLES: Record<PaymentStatus, string> = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Paid: 'bg-[#DCE8D9] text-[#234B36] border-[#234B36]/20',
  Failed: 'bg-red-100 text-red-800 border-red-200',
  Cancelled: 'bg-gray-100 text-gray-700 border-gray-200',
};

export const OrderStatusBadge: React.FC<{ status: OrderStatus }> = ({ status }) => {
  const { t } = useTranslation('common');
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        ORDER_STATUS_STYLES[status] || 'bg-gray-100 text-gray-700'
      }`}
    >
      {t(`status.order.${status}`, { defaultValue: status })}
    </span>
  );
};

export const PaymentStatusBadge: React.FC<{ status: PaymentStatus }> = ({ status }) => {
  const { t } = useTranslation('common');
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        PAYMENT_STATUS_STYLES[status] || 'bg-gray-100 text-gray-700'
      }`}
    >
      {t(`status.payment.${status}`, { defaultValue: status })}
    </span>
  );
};

export const StockStatusBadge: React.FC<{
  stock: number;
  threshold: number;
  isAvailable: boolean;
}> = ({ stock, threshold, isAvailable }) => {
  const { t } = useTranslation('common');
  if (!isAvailable || stock <= 0) {
    return (
      <span className="inline-flex items-center whitespace-nowrap rounded-full bg-red-100 px-2 py-0.5 text-[11px] sm:text-xs font-semibold text-red-800 shrink-0">
        {t('status.outOfStock')}
      </span>
    );
  }
  if (stock <= threshold) {
    return (
      <span className="inline-flex items-center whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-[11px] sm:text-xs font-semibold text-amber-800 shrink-0">
        {t('status.lowStock', { count: stock })}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-full bg-[#DCE8D9] px-2 py-0.5 text-[11px] sm:text-xs font-semibold text-[#234B36] shrink-0">
      {t('status.inStock')}
    </span>
  );
};
