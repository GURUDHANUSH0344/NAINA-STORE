import { assertSupabaseConfigured, supabase } from '../lib/supabase';
import type { Message, MessageConversation } from '../types';

export const messageService = {
  async createConversation(params: {
    customerName: string;
    customerPhone?: string;
    customerEmail?: string;
    subject: string;
    initialMessage: string;
    relatedOrderId?: string | null;
  }): Promise<{ conversation_id: string; guest_token: string }> {
    assertSupabaseConfigured();
    const { data, error } = await supabase.rpc('create_customer_conversation', {
      p_customer_name: params.customerName,
      p_customer_phone: params.customerPhone || '',
      p_customer_email: params.customerEmail || '',
      p_subject: params.subject,
      p_initial_message: params.initialMessage,
      p_related_order_id: params.relatedOrderId || null,
    });
    if (error) throw error;
    return data as { conversation_id: string; guest_token: string };
  },

  async getConversationWithGuestToken(
    conversationId: string,
    guestToken: string
  ): Promise<{ conversation: MessageConversation; messages: Message[] } | null> {
    assertSupabaseConfigured();
    const { data, error } = await supabase.rpc('get_guest_conversation', {
      p_conversation_id: conversationId,
      p_guest_token: guestToken,
    });
    if (error) throw error;
    return data as { conversation: MessageConversation; messages: Message[] } | null;
  },

  async sendGuestOrCustomerMessage(params: {
    conversationId: string;
    guestToken: string;
    body: string;
  }): Promise<Message> {
    assertSupabaseConfigured();
    const { data, error } = await supabase.rpc('send_guest_message', {
      p_conversation_id: params.conversationId,
      p_guest_token: params.guestToken,
      p_body: params.body,
    });
    if (error) throw error;
    return data as Message;
  },

  async getMyConversations(userId: string): Promise<MessageConversation[]> {
    assertSupabaseConfigured();
    const { data, error } = await supabase
      .from('message_conversations')
      .select('*')
      .eq('customer_id', userId)
      .order('last_message_at', { ascending: false });
    if (error) throw error;
    return (data as MessageConversation[]) || [];
  },

  async getAllConversationsAdmin(): Promise<MessageConversation[]> {
    assertSupabaseConfigured();
    const { data, error } = await supabase
      .from('message_conversations')
      .select('*')
      .order('last_message_at', { ascending: false });
    if (error) throw error;
    return (data as MessageConversation[]) || [];
  },

  async getMessages(conversationId: string): Promise<Message[]> {
    assertSupabaseConfigured();
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return (data as Message[]) || [];
  },

  async sendAdminReply(conversationId: string, body: string): Promise<Message> {
    assertSupabaseConfigured();
    const { data: userData } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: conversationId,
        sender_role: 'admin',
        sender_id: userData.user?.id || null,
        body: body.trim(),
        is_read: true,
      })
      .select('*')
      .single();
    if (error) throw error;

    await supabase
      .from('message_conversations')
      .update({
        last_message_at: new Date().toISOString(),
        unread_by_admin: 0,
      })
      .eq('id', conversationId);

    return data as Message;
  },

  async markConversationReadByAdmin(conversationId: string): Promise<void> {
    assertSupabaseConfigured();
    await supabase
      .from('messages')
      .update({ is_read: true })
      .eq('conversation_id', conversationId)
      .eq('sender_role', 'customer');

    await supabase
      .from('message_conversations')
      .update({ unread_by_admin: 0 })
      .eq('id', conversationId);
  },
};
