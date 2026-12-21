export type UserRole = 'customer' | 'admin';

export interface Profile {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ShopColors {
  primary: string;
  beige: string;
  earth: string;
  softGreen: string;
  darkText: string;
}

export interface SocialLinks {
  instagram?: string;
  facebook?: string;
  twitter?: string;
}

export interface ShopSettings {
  id: string;
  shop_name: string;
  logo_url: string;
  logo_path: string;
  favicon_url: string;
  favicon_path: string;
  tagline: string;
  description: string;
  phone: string;
  whatsapp_number: string;
  email: string;
  address: string;
  city: string;
  state: string;
  postal_code: string;
  opening_time: string;
  closing_time: string;
  working_days: string;
  social_links: SocialLinks;
  colors: ShopColors;
  website_title: string;
  website_description: string;
  footer_text: string;
  is_active: boolean;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  name_ta?: string;
  slug: string;
  description: string;
  description_ta?: string;
  image_url: string;
  image_path: string;
  icon_name: string;
  display_order: number;
  is_active: boolean;
  product_count?: number;
  created_at: string;
  updated_at: string;
}

export type ImageSourceProvider =
  | 'upload'
  | 'camera'
  | 'openverse'
  | 'wikimedia'
  | 'openfoodfacts';

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  storage_path: string;
  is_primary: boolean;
  display_order: number;
  source_provider?: ImageSourceProvider | string;
  source_image_id?: string;
  source_url?: string;
  attribution?: string;
  imported_at?: string | null;
  created_at: string;
}

export interface Product {
  id: string;
  category_id: string;
  name: string;
  name_ta?: string;
  slug: string;
  description: string;
  description_ta?: string;
  price: number;
  unit: string;
  stock_quantity: number;
  low_stock_threshold: number;
  is_available: boolean;
  is_featured: boolean;
  is_bestseller: boolean;
  is_new_arrival: boolean;
  created_at: string;
  updated_at: string;
  category?: Category;
  images?: ProductImage[];
}

export type HomepageSectionType =
  | 'hero'
  | 'intro'
  | 'categories'
  | 'featured'
  | 'bestsellers'
  | 'new_arrivals'
  | 'offers'
  | 'why_choose'
  | 'contact'
  | 'custom_promo';

export interface HomepageSection {
  id: string;
  section_key: string;
  title: string;
  subtitle: string;
  section_type: HomepageSectionType;
  content: Record<string, unknown>;
  display_order: number;
  is_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  image_url: string;
  storage_path: string;
  button_text: string;
  button_link: string;
  placement: 'hero' | 'promo' | 'offer';
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Offer {
  id: string;
  name: string;
  description: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  applicable_product_ids: string[];
  applicable_category_ids: string[];
  min_order_amount: number;
  start_date: string;
  end_date: string;
  banner_url: string;
  banner_path: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DeliverySettings {
  id: string;
  delivery_charge: number;
  free_delivery_threshold: number;
  min_order_amount: number;
  is_delivery_available: boolean;
  delivery_areas: string[];
  estimated_delivery_text: string;
  updated_at: string;
}

export interface Address {
  id: string;
  user_id: string;
  label: string;
  full_name: string;
  phone: string;
  address_line: string;
  area: string;
  landmark: string;
  city: string;
  postal_code: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Preparing'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Cancelled';

export interface Order {
  id: string;
  order_number: string;
  customer_id: string | null;
  access_token: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  delivery_address: string;
  area_locality: string;
  landmark: string;
  delivery_instructions: string;
  order_source: 'website' | 'whatsapp';
  subtotal: number;
  delivery_charge: number;
  discount_amount: number;
  offer_id: string | null;
  grand_total: number;
  payment_method: 'COD';
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  stock_deducted: boolean;
  notes: string;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
  history?: OrderStatusHistory[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  product_name_ta?: string;
  unit_price: number;
  unit: string;
  quantity: number;
  line_total: number;
  created_at: string;
}

export interface OrderStatusHistory {
  id: string;
  order_id: string;
  previous_status: string | null;
  new_status: string;
  note: string;
  changed_by: string | null;
  created_at: string;
}

export interface MessageConversation {
  id: string;
  customer_id: string | null;
  guest_token: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  subject: string;
  related_order_id: string | null;
  last_message_at: string;
  unread_by_admin: number;
  unread_by_customer: number;
  status: 'open' | 'closed';
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_role: 'customer' | 'admin';
  sender_id: string | null;
  body: string;
  is_read: boolean;
  created_at: string;
}

export interface AdminActivityLog {
  id: string;
  admin_id: string | null;
  admin_email: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: Record<string, unknown>;
  created_at: string;
}

export interface CartItem {
  productId: string;
  name: string;
  nameTa?: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  categoryNameTa?: string;
  price: number;
  unit: string;
  quantity: number;
  stockQuantity: number;
  imageUrl: string;
}

export interface BillSummary {
  subtotal: number;
  deliveryCharge: number;
  discountAmount: number;
  grandTotal: number;
  isFreeDelivery: boolean;
  amountForFreeDelivery: number;
  meetsMinimumOrder: boolean;
  minOrderAmount: number;
}
