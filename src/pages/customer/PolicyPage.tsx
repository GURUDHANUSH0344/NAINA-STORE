import React from 'react';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { useShopStore } from '../../store/shopStore';

export const PolicyPage: React.FC<{ type: 'privacy' | 'terms' }> = ({ type }) => {
  const { settings } = useShopStore();
  const isPrivacy = type === 'privacy';

  return (
    <CustomerLayout>
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="rounded-3xl bg-white border border-[#234B36]/10 p-6 sm:p-10 shadow-xs space-y-4">
          <h1 className="font-display text-3xl font-bold text-[#234B36]">
            {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
          </h1>
          <p className="text-sm text-[#26352B]/80 leading-relaxed">
            {isPrivacy
              ? `${settings.shop_name} respects your privacy. Customer names, phone numbers, delivery addresses, and order records are used solely to fulfill grocery orders, communicate delivery updates, and improve neighborhood service. We do not sell or share personal details with unrelated third parties.`
              : `Orders placed on ${settings.shop_name} are fulfilled based on live inventory availability and verified store pricing at the time of checkout. Payment is collected via Cash on Delivery (COD) upon delivery. WhatsApp order messages act as enquiries until confirmed by our store team.`}
          </p>
          <p className="text-xs text-[#A47752]">
            For questions, contact {settings.email} or call {settings.phone}.
          </p>
        </div>
      </div>
    </CustomerLayout>
  );
};
