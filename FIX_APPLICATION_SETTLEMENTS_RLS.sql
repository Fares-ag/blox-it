-- ============================================
-- FIX: Enable RLS on application_settlements
-- ============================================
-- Supabase Security Advisor warning:
--   "RLS Disabled in Public" for public.application_settlements
--
-- Run in Supabase Dashboard -> SQL Editor.
-- Safe to re-run.
-- ============================================

CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
DECLARE
  user_role TEXT;
  user_email TEXT;
BEGIN
  IF (auth.jwt() ->> 'role') = 'admin' OR (auth.jwt() ->> 'user_role') = 'admin' THEN
    RETURN TRUE;
  END IF;

  SELECT COALESCE(raw_user_meta_data->>'role', raw_user_meta_data->>'user_role')
    INTO user_role
  FROM auth.users
  WHERE id = auth.uid();

  IF user_role = 'admin' THEN
    RETURN TRUE;
  END IF;

  user_email := auth.jwt() ->> 'email';
  IF user_email IS NOT NULL THEN
    SELECT COALESCE(raw_user_meta_data->>'role', raw_user_meta_data->>'user_role')
      INTO user_role
    FROM auth.users
    WHERE LOWER(email) = LOWER(user_email);

    IF user_role = 'admin' THEN
      RETURN TRUE;
    END IF;
  END IF;

  RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION current_user_email()
RETURNS TEXT AS $$
BEGIN
  RETURN auth.jwt() ->> 'email';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

ALTER TABLE IF EXISTS public.application_settlements ENABLE ROW LEVEL SECURITY;

-- Drop any permissive policies if they exist
DROP POLICY IF EXISTS "Allow public read access" ON public.application_settlements;
DROP POLICY IF EXISTS "Allow public insert" ON public.application_settlements;
DROP POLICY IF EXISTS "Allow public update" ON public.application_settlements;
DROP POLICY IF EXISTS "Allow public delete" ON public.application_settlements;
DROP POLICY IF EXISTS "Allow public access" ON public.application_settlements;

-- Admins: full management
DROP POLICY IF EXISTS "Admins can manage settlements" ON public.application_settlements;
CREATE POLICY "Admins can manage settlements"
  ON public.application_settlements
  FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

-- Customers: read own settlements
DROP POLICY IF EXISTS "Customers can read own settlements" ON public.application_settlements;
CREATE POLICY "Customers can read own settlements"
  ON public.application_settlements
  FOR SELECT
  USING (
    auth.role() = 'authenticated' AND
    LOWER(COALESCE(customer_email, '')) = LOWER(COALESCE(current_user_email(), ''))
  );

-- Customers: create settlement requests for their own application
DROP POLICY IF EXISTS "Customers can create settlement requests" ON public.application_settlements;
CREATE POLICY "Customers can create settlement requests"
  ON public.application_settlements
  FOR INSERT
  WITH CHECK (
    auth.role() = 'authenticated' AND
    requested_by = 'customer' AND
    status = 'pending' AND
    LOWER(COALESCE(customer_email, '')) = LOWER(COALESCE(current_user_email(), '')) AND
    EXISTS (
      SELECT 1
      FROM public.applications a
      WHERE a.id = application_id
        AND LOWER(COALESCE(a.customer_email, '')) = LOWER(COALESCE(current_user_email(), ''))
    )
  );

-- Customers: cancel their own pending settlement request
DROP POLICY IF EXISTS "Customers can cancel own pending settlement requests" ON public.application_settlements;
CREATE POLICY "Customers can cancel own pending settlement requests"
  ON public.application_settlements
  FOR UPDATE
  USING (
    auth.role() = 'authenticated' AND
    requested_by = 'customer' AND
    status = 'pending' AND
    LOWER(COALESCE(customer_email, '')) = LOWER(COALESCE(current_user_email(), ''))
  )
  WITH CHECK (
    auth.role() = 'authenticated' AND
    requested_by = 'customer' AND
    status = 'cancelled' AND
    cancelled_at IS NOT NULL AND
    LOWER(COALESCE(customer_email, '')) = LOWER(COALESCE(current_user_email(), ''))
  );

-- Verify
SELECT policyname, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'application_settlements'
ORDER BY cmd, policyname;


