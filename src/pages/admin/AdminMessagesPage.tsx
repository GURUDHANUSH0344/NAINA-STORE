import React, { useEffect, useState } from 'react';
import { MessageSquare, Search, Send } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { messageService } from '../../services/messageService';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { formatDateTime } from '../../utils/format';
import type { Message, MessageConversation } from '../../types';

export const AdminMessagesPage: React.FC = () => {
  const { t } = useTranslation('admin');
  const [conversations, setConversations] = useState<MessageConversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [reply, setReply] = useState('');
  const [search, setSearch] = useState('');
  const [sending, setSending] = useState(false);

  const loadConversations = async () => {
    try {
      const list = await messageService.getAllConversationsAdmin();
      setConversations(list);
      if (!selectedId && list.length > 0) {
        setSelectedId(list[0].id);
      }
    } catch {
      toast.error('Failed to load conversations');
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    messageService
      .getMessages(selectedId)
      .then((msgs) => {
        setMessages(msgs);
        return messageService.markConversationReadByAdmin(selectedId);
      })
      .then(() => {
        setConversations((prev) =>
          prev.map((c) => (c.id === selectedId ? { ...c, unread_by_admin: 0 } : c))
        );
      })
      .catch(() => {});

    if (!isSupabaseConfigured) return;
    const channel = supabase
      .channel(`admin-conv-${selectedId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${selectedId}`,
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
  }, [selectedId]);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !reply.trim()) return;
    setSending(true);
    try {
      const msg = await messageService.sendAdminReply(selectedId, reply);
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      setReply('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send reply');
    } finally {
      setSending(false);
    }
  };

  const filteredConvs = conversations.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.customer_name.toLowerCase().includes(q) ||
      c.customer_phone.toLowerCase().includes(q) ||
      c.subject.toLowerCase().includes(q)
    );
  });

  const activeConv = conversations.find((c) => c.id === selectedId);

  return (
    <AdminLayout
      title={t('messages.title')}
      subtitle={t('messages.subtitle')}
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 min-h-[480px] min-w-0">
        {/* Conversation List */}
        <div className="min-w-0 rounded-2xl bg-white border border-[#234B36]/10 p-4 flex flex-col">
          <div className="relative mb-3">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#A47752]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers..."
              className="w-full rounded-xl border border-[#234B36]/20 pl-9 pr-3 py-2 text-sm"
            />
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
            {filteredConvs.length === 0 ? (
              <p className="text-sm text-[#26352B]/60 text-center py-8">No conversations yet.</p>
            ) : (
              filteredConvs.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`w-full text-left p-3 rounded-xl transition ${
                    selectedId === c.id ? 'bg-[#DCE8D9]/70' : 'hover:bg-[#F1E8D5]/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-[#234B36] truncate">
                      {c.customer_name}
                    </span>
                    {c.unread_by_admin > 0 && (
                      <span className="rounded-full bg-[#234B36] px-2 py-0.5 text-[10px] font-bold text-white">
                        {c.unread_by_admin}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#A47752] truncate">{c.subject}</p>
                  <p className="text-[11px] text-[#26352B]/55 mt-0.5">{c.customer_phone}</p>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Thread View */}
        <div className="min-w-0 lg:col-span-2 rounded-2xl bg-white border border-[#234B36]/10 flex flex-col overflow-hidden">
          {activeConv ? (
            <>
              <div className="border-b border-gray-100 px-5 py-4 bg-[#F1E8D5]/30">
                <h3 className="font-display font-semibold text-[#234B36]">
                  {activeConv.customer_name} — {activeConv.subject}
                </h3>
                <p className="text-xs text-[#26352B]/65">
                  {activeConv.customer_phone} {activeConv.customer_email && `· ${activeConv.customer_email}`}
                </p>
              </div>

              <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[420px]">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.sender_role === 'admin' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                        m.sender_role === 'admin'
                          ? 'bg-[#234B36] text-white'
                          : 'bg-[#F1E8D5] text-[#26352B]'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{m.body}</p>
                      <p className="mt-1 text-[10px] opacity-70">
                        {formatDateTime(m.created_at)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleSendReply}
                className="border-t border-gray-100 p-4 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Write a reply..."
                  className="flex-1 rounded-xl border border-[#234B36]/20 px-4 py-2.5 text-sm focus:outline-none focus:border-[#234B36]"
                />
                <button
                  type="submit"
                  disabled={sending || !reply.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#234B36] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a3828] disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  Send
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-[#26352B]/55">
              <MessageSquare className="h-10 w-10 mb-2 opacity-40" />
              <p className="text-sm">Select a customer conversation to view and reply.</p>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};
