-- Run this once in Supabase SQL Editor to grant table/RPC permissions and promote your admin user.

GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON
  public.shop_settings,
  public.categories,
  public.products,
  public.product_images,
  public.homepage_sections,
  public.banners,
  public.offers,
  public.delivery_settings
TO anon, authenticated;

GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_cod_order(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, UUID, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_order_by_token(UUID, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_order_status(UUID, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_customer_conversation(TEXT, TEXT, TEXT, TEXT, TEXT, UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_guest_conversation(UUID, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.send_guest_message(UUID, TEXT, TEXT) TO anon, authenticated;

INSERT INTO public.profiles (id, email, full_name, role, is_active)
SELECT id, email, 'Store Owner', 'admin', true
FROM auth.users
WHERE email = 'ranjithran2345@gmail.com'
ON CONFLICT (id) DO UPDATE
SET role = 'admin', is_active = true;
