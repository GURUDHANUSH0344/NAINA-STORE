import React, { useEffect, useState } from 'react';
import { Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { useShopStore } from '../../store/shopStore';
import { messageService } from '../../services/messageService';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { buildWhatsAppUrl, formatDateTime } from '../../utils/format';
import type { Message } from '../../types';

const STORAGE_KEY = 'naina-store-guest-chat-v1';

export const ContactPage: React.FC = () => {
  const { t } = useTranslation(['customer', 'common']);
  const { settings } = useShopStore();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState(() => t('customer:contact.defaultSubject'));
  const [messageText, setMessageText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [activeConv, setActiveConv] = useState<{
    conversationId: string;
    guestToken: string;
  } | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [messages, setMessages] = useState<Message[]>([]);
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    if (!activeConv || !isSupabaseConfigured) return;

    messageService
      .getConversationWithGuestToken(activeConv.conversationId, activeConv.guestToken)
      .then((res) => {
        if (res?.messages) setMessages(res.messages);
      })
      .catch(() => {});

    const channel = supabase
      .channel(`customer-conv-${activeConv.conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${activeConv.conversationId}`,
        },
        (payload) => {
          const next = payload.new as Message;
          setMessages((prev) => (prev.some((m) => m.id === next.id) ? prev : [...prev, next]));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeConv]);

  const handleStartConversation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !messageText.trim()) {
      toast.error(t('customer:contact.validationRequired'));
      return;
    }
    setSubmitting(true);
    try {
      const res = await messageService.createConversation({
        customerName: name,
        customerPhone: phone,
        customerEmail: '',
        subject,
        initialMessage: messageText,
      });
      const convRef = {
        conversationId: res.conversation_id,
        guestToken: res.guest_token,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(convRef));
      setActiveConv(convRef);
      setMessageText('');
      toast.success(t('customer:contact.messageSent'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !replyText.trim()) return;
    try {
      const msg = await messageService.sendGuestOrCustomerMessage({
        conversationId: activeConv.conversationId,
        guestToken: activeConv.guestToken,
        body: replyText,
      });
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      setReplyText('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send reply');
    }
  };

  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    `Hello ${settings.shop_name}! I would like to contact the store.`
  );

  return (
    <CustomerLayout>
      <div className="mx-auto max-w-6xl px-3 sm:px-4 py-6 sm:py-10 space-y-6 sm:space-y-8">
        <div>
          <h1 className="font-display fluid-page-title font-bold text-[#234B36]">
            {t('customer:contact.title', { shopName: settings.shop_name })}
          </h1>
          <p className="text-sm text-[#26352B]/70 mt-1">
            {t('customer:contact.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Store Info */}
          <div className="min-w-0 rounded-3xl bg-white border border-[#234B36]/10 p-5 sm:p-8 shadow-xs space-y-5">
            <h2 className="font-display text-xl font-bold text-[#234B36]">
              {t('customer:contact.storeInfo')}
            </h2>
            <div className="space-y-4 text-sm text-[#26352B] min-w-0">
              <p className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-[#A47752] shrink-0 mt-0.5" />
                <span className="break-words min-w-0">
                  {settings.address}, {settings.city}, {settings.state} {settings.postal_code}
                </span>
              </p>
              <p className="flex items-center gap-3">
                <Phone className="h-5 w-5 text-[#A47752] shrink-0" />
                <span className="break-all min-w-0">{settings.phone}</span>
              </p>
              <p className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-[#A47752] shrink-0" />
                <span className="break-all min-w-0">{settings.email}</span>
              </p>
              <p className="flex items-center gap-3">
                <Clock className="h-5 w-5 text-[#A47752] shrink-0" />
                <span>
                  {settings.working_days}: {settings.opening_time} – {settings.closing_time}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={`tel:${settings.phone}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#234B36] px-5 py-2.5 text-sm font-semibold text-white"
              >
                <Phone className="h-4 w-4" />
                {t('customer:contact.callShop')}
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-[#234B36]/25 bg-[#F1E8D5] px-5 py-2.5 text-sm font-semibold text-[#234B36]"
              >
                <MessageCircle className="h-4 w-4" />
                {t('customer:contact.whatsapp')}
              </a>
            </div>
          </div>

          {/* Live Messaging Form / Thread */}
          <div className="min-w-0 rounded-3xl bg-white border border-[#234B36]/10 p-5 sm:p-8 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#234B36]">
                {t('customer:contact.messageTitle', { shopName: settings.shop_name })}
              </h2>
              {activeConv && (
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem(STORAGE_KEY);
                    setActiveConv(null);
                    setMessages([]);
                  }}
                  className="text-xs font-semibold text-[#A47752] hover:underline"
                >
                  {t('customer:contact.startNew')}
                </button>
              )}
            </div>

            {!activeConv ? (
              <form onSubmit={handleStartConversation} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('customer:contact.yourName')}
                    className="rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t('customer:contact.mobileNumber')}
                    className="rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={t('customer:contact.subject')}
                  className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
                />
                <textarea
                  rows={4}
                  required
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder={t('customer:contact.messagePlaceholder')}
                  className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-white"
                >
                  <Send className="h-4 w-4" />
                  {submitting ? t('customer:contact.sending') : t('customer:contact.sendMessage')}
                </button>
              </form>
            ) : (
              <div className="space-y-3">
                <div className="h-64 overflow-y-auto rounded-2xl bg-[#F1E8D5]/30 p-4 space-y-2.5 border border-[#234B36]/10">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`flex ${
                        m.sender_role === 'customer' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs ${
                          m.sender_role === 'customer'
                            ? 'bg-[#234B36] text-white'
                            : 'bg-white border border-[#234B36]/15 text-[#26352B]'
                        }`}
                      >
                        <p>{m.body}</p>
                        <p className="text-[10px] opacity-65 mt-1">
                          {m.sender_role === 'admin'
                            ? settings.shop_name
                            : t('customer:contact.you')}{' '}
                          · {formatDateTime(m.created_at)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleSendFollowUp} className="flex gap-2 min-w-0">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={t('customer:contact.followUpPlaceholder')}
                    className="flex-1 min-w-0 rounded-xl border border-[#234B36]/20 px-3.5 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#234B36] px-4 py-2 text-sm font-semibold text-white shrink-0"
                  >
                    {t('customer:contact.send')}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </CustomerLayout>
  );
};
