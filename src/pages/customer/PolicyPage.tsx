import React from 'react';
import { useTranslation } from 'react-i18next';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { useShopStore } from '../../store/shopStore';

export const PolicyPage: React.FC<{ type: 'privacy' | 'terms' }> = ({ type }) => {
  const { t, i18n } = useTranslation('customer');
  const isTamil = i18n.language?.startsWith('ta');
  const { settings } = useShopStore();
  const isPrivacy = type === 'privacy';

  return (
    <CustomerLayout>
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="rounded-3xl bg-white border border-[#234B36]/10 p-6 sm:p-10 shadow-xs space-y-4">
          <h1 className="font-display text-3xl font-bold text-[#234B36]">
            {isPrivacy ? t('policy.privacyTitle') : t('policy.termsTitle')}
          </h1>
          <p className="text-sm text-[#26352B]/80 leading-relaxed">
            {isPrivacy
              ? isTamil
                ? `${settings.shop_name} உங்கள் தனியுரிமையை மதிக்கிறது. வாடிக்கையாளர் பெயர், தொலைபேசி எண், டெலிவரி முகவரி மற்றும் ஆர்டர் விவரங்கள் மளிகை ஆர்டர்களை நிறைவேற்றவும் டெலிவரி தகவல்களைப் பகிரவும் மட்டுமே பயன்படுத்தப்படுகின்றன. மூன்றாம் தரப்பினருடன் தனிப்பட்ட விவரங்கள் பகிரப்படாது.`
                : `${settings.shop_name} respects your privacy. Customer names, phone numbers, delivery addresses, and order records are used solely to fulfill grocery orders, communicate delivery updates, and improve neighborhood service. We do not sell or share personal details with unrelated third parties.`
              : isTamil
              ? `${settings.shop_name}-இல் செய்யப்படும் ஆர்டர்கள் நேரடி கையிருப்பு மற்றும் சரிபார்க்கப்பட்ட கடை விலையின் அடிப்படையில் நிறைவேற்றப்படுகின்றன. டெலிவரி செய்யும்போது பணம் செலுத்திப் பெறுதல் (COD) மூலம் கட்டணம் வசூலிக்கப்படும். கடை உரிமையாளர் உறுதிப்படுத்தும் வரை வாட்ஸ்அப் செய்திகள் ஆர்டர் கோரிக்கையாகக் கருதப்படும்.`
              : `Orders placed on ${settings.shop_name} are fulfilled based on live inventory availability and verified store pricing at the time of checkout. Payment is collected via Cash on Delivery (COD) upon delivery. WhatsApp order messages act as enquiries until confirmed by our store team.`}
          </p>
          <p className="text-xs text-[#A47752]">
            {settings.email} · {settings.phone}
          </p>
        </div>
      </div>
    </CustomerLayout>
  );
};
