-- PERBAIKAN KEAMANAN: jalankan seluruh file ini sekali di Supabase SQL Editor,
-- SETELAH versi aplikasi yang baru selesai dideploy.

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- 1. plain_password tidak bisa dibaca dari API; role tidak bisa diubah sendiri
REVOKE SELECT, INSERT, UPDATE ON public.profiles FROM anon, authenticated;
GRANT SELECT (id, full_name, nik, unit_name, role, default_class, updated_at) ON public.profiles TO anon, authenticated;
GRANT UPDATE (full_name, nik, unit_name, default_class, updated_at) ON public.profiles TO authenticated;

-- 2. Pendaftaran tidak bisa memilih role admin
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, nik, unit_name, role, plain_password)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'full_name', 'User Baru'),
    new.raw_user_meta_data->>'nik',
    COALESCE(new.raw_user_meta_data->>'unit_name', 'SMK Mitra Industri MM2100'),
    CASE WHEN new.raw_user_meta_data->>'role' = 'kepsek' THEN 'kepsek' ELSE 'walas' END,
    new.raw_user_meta_data->>'plain_password'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 3. Email dan password hanya untuk admin
CREATE OR REPLACE FUNCTION public.admin_get_accounts()
RETURNS TABLE (id UUID, email TEXT, plain_password TEXT) AS $$
BEGIN
  IF (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid()) IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Hanya admin yang boleh melihat data akun';
  END IF;
  RETURN QUERY
    SELECT u.id, u.email::text, p.plain_password
    FROM auth.users u JOIN public.profiles p ON p.id = u.id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth;

REVOKE ALL ON FUNCTION public.admin_get_accounts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_accounts() TO authenticated;
NOTIFY pgrst, 'reload schema';

-- 4. PERIKSA: pastikan semua akun di daftar ini memang admin yang Anda kenal
SELECT p.full_name, u.email, u.created_at
FROM public.profiles p JOIN auth.users u ON u.id = p.id
WHERE p.role = 'admin';
