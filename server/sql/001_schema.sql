-- ============================================================================
-- All Bengal Municipal Workmens Federation (ABMWF)
-- Supabase PostgreSQL Database Schema
-- File: 001_schema.sql
-- ============================================================================
-- Run this script in your NEW, SEPARATE ABMWF Supabase project's SQL Editor.
-- Do NOT run against the original ABMPS database.
-- ============================================================================

-- Enable pgcrypto for gen_random_uuid() (usually enabled by default in Supabase)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Trigger helper function to maintain updated_at timestamps
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- TABLE 1: districts
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.districts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  district_name VARCHAR(150) UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT districts_name_not_empty CHECK (BTRIM(district_name) <> '')
);

DROP TRIGGER IF EXISTS trg_districts_updated_at ON public.districts;
CREATE TRIGGER trg_districts_updated_at
  BEFORE UPDATE ON public.districts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- TABLE 2: municipalities
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.municipalities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  district_id UUID NOT NULL REFERENCES public.districts(id) ON DELETE RESTRICT,
  municipality_name VARCHAR(200) NOT NULL,
  municipality_type VARCHAR(50) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT municipalities_name_not_empty CHECK (BTRIM(municipality_name) <> ''),
  CONSTRAINT municipalities_type_check CHECK (
    municipality_type IN ('Municipality', 'Municipal Corporation')
  )
);

-- Case-insensitive unique index on (district_id, trimmed municipality_name)
CREATE UNIQUE INDEX IF NOT EXISTS idx_municipalities_district_name_ci
  ON public.municipalities (district_id, LOWER(BTRIM(municipality_name)));

CREATE INDEX IF NOT EXISTS idx_municipalities_district_id
  ON public.municipalities (district_id);

CREATE INDEX IF NOT EXISTS idx_municipalities_type
  ON public.municipalities (municipality_type);

DROP TRIGGER IF EXISTS trg_municipalities_updated_at ON public.municipalities;
CREATE TRIGGER trg_municipalities_updated_at
  BEFORE UPDATE ON public.municipalities
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- TABLE 3: membership_records
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.membership_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  municipality_id UUID NOT NULL REFERENCES public.municipalities(id) ON DELETE RESTRICT,
  membership_year INTEGER NOT NULL,
  total_members INTEGER NOT NULL DEFAULT 0,
  total_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  unit_conference_date DATE,
  receipt_no VARCHAR(100),
  receipt_date DATE,
  remark TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT membership_records_unique_muni_year UNIQUE (municipality_id, membership_year),
  CONSTRAINT membership_records_year_check CHECK (membership_year BETWEEN 1950 AND 2100),
  CONSTRAINT membership_records_total_members_check CHECK (total_members >= 0),
  CONSTRAINT membership_records_total_amount_check CHECK (total_amount >= 0)
);

CREATE INDEX IF NOT EXISTS idx_membership_records_year
  ON public.membership_records (membership_year);

CREATE INDEX IF NOT EXISTS idx_membership_records_municipality_id
  ON public.membership_records (municipality_id);

CREATE INDEX IF NOT EXISTS idx_membership_records_receipt_no
  ON public.membership_records (receipt_no);

DROP TRIGGER IF EXISTS trg_membership_records_updated_at ON public.membership_records;
CREATE TRIGGER trg_membership_records_updated_at
  BEFORE UPDATE ON public.membership_records
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- TABLE 4: unit_committees
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.unit_committees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  municipality_id UUID NOT NULL REFERENCES public.municipalities(id) ON DELETE RESTRICT,
  membership_year INTEGER NOT NULL,
  secretary_name VARCHAR(200),
  secretary_phone VARCHAR(20),
  president_name VARCHAR(200),
  president_phone VARCHAR(20),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unit_committees_unique_muni_year UNIQUE (municipality_id, membership_year),
  CONSTRAINT unit_committees_year_check CHECK (membership_year BETWEEN 1950 AND 2100)
);

CREATE INDEX IF NOT EXISTS idx_unit_committees_year
  ON public.unit_committees (membership_year);

CREATE INDEX IF NOT EXISTS idx_unit_committees_municipality_id
  ON public.unit_committees (municipality_id);

DROP TRIGGER IF EXISTS trg_unit_committees_updated_at ON public.unit_committees;
CREATE TRIGGER trg_unit_committees_updated_at
  BEFORE UPDATE ON public.unit_committees
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- TABLE 5: district_committees
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.district_committees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  district_id UUID NOT NULL REFERENCES public.districts(id) ON DELETE RESTRICT,
  membership_year INTEGER NOT NULL,
  district_conference_date DATE,
  secretary_name VARCHAR(200),
  secretary_phone VARCHAR(20),
  president_name VARCHAR(200),
  president_phone VARCHAR(20),
  cashier_name VARCHAR(200),
  cashier_phone VARCHAR(20),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT district_committees_unique_dist_year UNIQUE (district_id, membership_year),
  CONSTRAINT district_committees_year_check CHECK (membership_year BETWEEN 1950 AND 2100)
);

CREATE INDEX IF NOT EXISTS idx_district_committees_year
  ON public.district_committees (membership_year);

CREATE INDEX IF NOT EXISTS idx_district_committees_district_id
  ON public.district_committees (district_id);

DROP TRIGGER IF EXISTS trg_district_committees_updated_at ON public.district_committees;
CREATE TRIGGER trg_district_committees_updated_at
  BEFORE UPDATE ON public.district_committees
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Row Level Security (RLS)
-- Strict admin-only access; public/anonymous users cannot read or write.
-- All business operations go through the Node.js backend using service_role
-- after verifying the administrator's Supabase Auth JWT.
-- ----------------------------------------------------------------------------
ALTER TABLE public.districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.municipalities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unit_committees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.district_committees ENABLE ROW LEVEL SECURITY;

-- Helper function to check whether the current JWT belongs to an ABMWF admin
CREATE OR REPLACE FUNCTION public.is_abmwf_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT
    auth.role() = 'service_role'
    OR (
      auth.role() = 'authenticated'
      AND (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    );
$$;

-- Districts policies
DROP POLICY IF EXISTS "abmwf_admin_all_districts" ON public.districts;
CREATE POLICY "abmwf_admin_all_districts"
  ON public.districts
  FOR ALL
  USING (public.is_abmwf_admin())
  WITH CHECK (public.is_abmwf_admin());

-- Municipalities policies
DROP POLICY IF EXISTS "abmwf_admin_all_municipalities" ON public.municipalities;
CREATE POLICY "abmwf_admin_all_municipalities"
  ON public.municipalities
  FOR ALL
  USING (public.is_abmwf_admin())
  WITH CHECK (public.is_abmwf_admin());

-- Membership records policies
DROP POLICY IF EXISTS "abmwf_admin_all_membership_records" ON public.membership_records;
CREATE POLICY "abmwf_admin_all_membership_records"
  ON public.membership_records
  FOR ALL
  USING (public.is_abmwf_admin())
  WITH CHECK (public.is_abmwf_admin());

-- Unit committees policies
DROP POLICY IF EXISTS "abmwf_admin_all_unit_committees" ON public.unit_committees;
CREATE POLICY "abmwf_admin_all_unit_committees"
  ON public.unit_committees
  FOR ALL
  USING (public.is_abmwf_admin())
  WITH CHECK (public.is_abmwf_admin());

-- District committees policies
DROP POLICY IF EXISTS "abmwf_admin_all_district_committees" ON public.district_committees;
CREATE POLICY "abmwf_admin_all_district_committees"
  ON public.district_committees
  FOR ALL
  USING (public.is_abmwf_admin())
  WITH CHECK (public.is_abmwf_admin());

-- ----------------------------------------------------------------------------
-- Atomic Database Functions (RPC)
-- ----------------------------------------------------------------------------

-- 1. Atomically create municipality + membership record + optional unit committee
CREATE OR REPLACE FUNCTION public.create_municipality_with_details(
  p_district_id UUID,
  p_municipality_name TEXT,
  p_municipality_type TEXT,
  p_membership_year INTEGER,
  p_total_members INTEGER DEFAULT 0,
  p_total_amount NUMERIC DEFAULT 0,
  p_unit_conference_date DATE DEFAULT NULL,
  p_receipt_no TEXT DEFAULT NULL,
  p_receipt_date DATE DEFAULT NULL,
  p_remark TEXT DEFAULT NULL,
  p_secretary_name TEXT DEFAULT NULL,
  p_secretary_phone TEXT DEFAULT NULL,
  p_president_name TEXT DEFAULT NULL,
  p_president_phone TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_muni public.municipalities%ROWTYPE;
  v_record public.membership_records%ROWTYPE;
  v_unit public.unit_committees%ROWTYPE;
  v_has_unit BOOLEAN;
BEGIN
  INSERT INTO public.municipalities (district_id, municipality_name, municipality_type)
  VALUES (p_district_id, BTRIM(p_municipality_name), p_municipality_type)
  RETURNING * INTO v_muni;

  INSERT INTO public.membership_records (
    municipality_id,
    membership_year,
    total_members,
    total_amount,
    unit_conference_date,
    receipt_no,
    receipt_date,
    remark
  )
  VALUES (
    v_muni.id,
    p_membership_year,
    COALESCE(p_total_members, 0),
    COALESCE(p_total_amount, 0),
    p_unit_conference_date,
    NULLIF(BTRIM(COALESCE(p_receipt_no, '')), ''),
    p_receipt_date,
    NULLIF(BTRIM(COALESCE(p_remark, '')), '')
  )
  RETURNING * INTO v_record;

  v_has_unit :=
    NULLIF(BTRIM(COALESCE(p_secretary_name, '')), '') IS NOT NULL
    OR NULLIF(BTRIM(COALESCE(p_secretary_phone, '')), '') IS NOT NULL
    OR NULLIF(BTRIM(COALESCE(p_president_name, '')), '') IS NOT NULL
    OR NULLIF(BTRIM(COALESCE(p_president_phone, '')), '') IS NOT NULL;

  IF v_has_unit THEN
    INSERT INTO public.unit_committees (
      municipality_id,
      membership_year,
      secretary_name,
      secretary_phone,
      president_name,
      president_phone
    )
    VALUES (
      v_muni.id,
      p_membership_year,
      NULLIF(BTRIM(COALESCE(p_secretary_name, '')), ''),
      NULLIF(BTRIM(COALESCE(p_secretary_phone, '')), ''),
      NULLIF(BTRIM(COALESCE(p_president_name, '')), ''),
      NULLIF(BTRIM(COALESCE(p_president_phone, '')), '')
    )
    RETURNING * INTO v_unit;
  END IF;

  RETURN jsonb_build_object(
    'municipality', to_jsonb(v_muni),
    'membership_record', to_jsonb(v_record),
    'unit_committee', CASE WHEN v_has_unit THEN to_jsonb(v_unit) ELSE NULL END
  );
END;
$$;

-- 2. Atomically update municipality + upsert membership record + upsert unit committee
CREATE OR REPLACE FUNCTION public.update_municipality_with_details(
  p_municipality_id UUID,
  p_district_id UUID,
  p_municipality_name TEXT,
  p_municipality_type TEXT,
  p_membership_year INTEGER,
  p_total_members INTEGER DEFAULT 0,
  p_total_amount NUMERIC DEFAULT 0,
  p_unit_conference_date DATE DEFAULT NULL,
  p_receipt_no TEXT DEFAULT NULL,
  p_receipt_date DATE DEFAULT NULL,
  p_remark TEXT DEFAULT NULL,
  p_secretary_name TEXT DEFAULT NULL,
  p_secretary_phone TEXT DEFAULT NULL,
  p_president_name TEXT DEFAULT NULL,
  p_president_phone TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_muni public.municipalities%ROWTYPE;
  v_record public.membership_records%ROWTYPE;
  v_unit public.unit_committees%ROWTYPE;
  v_has_unit BOOLEAN;
BEGIN
  UPDATE public.municipalities
  SET
    district_id = COALESCE(p_district_id, district_id),
    municipality_name = COALESCE(NULLIF(BTRIM(p_municipality_name), ''), municipality_name),
    municipality_type = COALESCE(p_municipality_type, municipality_type)
  WHERE id = p_municipality_id
  RETURNING * INTO v_muni;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Municipality not found' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.membership_records (
    municipality_id,
    membership_year,
    total_members,
    total_amount,
    unit_conference_date,
    receipt_no,
    receipt_date,
    remark
  )
  VALUES (
    p_municipality_id,
    p_membership_year,
    COALESCE(p_total_members, 0),
    COALESCE(p_total_amount, 0),
    p_unit_conference_date,
    NULLIF(BTRIM(COALESCE(p_receipt_no, '')), ''),
    p_receipt_date,
    NULLIF(BTRIM(COALESCE(p_remark, '')), '')
  )
  ON CONFLICT (municipality_id, membership_year)
  DO UPDATE SET
    total_members = EXCLUDED.total_members,
    total_amount = EXCLUDED.total_amount,
    unit_conference_date = EXCLUDED.unit_conference_date,
    receipt_no = EXCLUDED.receipt_no,
    receipt_date = EXCLUDED.receipt_date,
    remark = EXCLUDED.remark
  RETURNING * INTO v_record;

  v_has_unit :=
    NULLIF(BTRIM(COALESCE(p_secretary_name, '')), '') IS NOT NULL
    OR NULLIF(BTRIM(COALESCE(p_secretary_phone, '')), '') IS NOT NULL
    OR NULLIF(BTRIM(COALESCE(p_president_name, '')), '') IS NOT NULL
    OR NULLIF(BTRIM(COALESCE(p_president_phone, '')), '') IS NOT NULL;

  IF v_has_unit OR EXISTS (
    SELECT 1 FROM public.unit_committees
    WHERE municipality_id = p_municipality_id AND membership_year = p_membership_year
  ) THEN
    INSERT INTO public.unit_committees (
      municipality_id,
      membership_year,
      secretary_name,
      secretary_phone,
      president_name,
      president_phone
    )
    VALUES (
      p_municipality_id,
      p_membership_year,
      NULLIF(BTRIM(COALESCE(p_secretary_name, '')), ''),
      NULLIF(BTRIM(COALESCE(p_secretary_phone, '')), ''),
      NULLIF(BTRIM(COALESCE(p_president_name, '')), ''),
      NULLIF(BTRIM(COALESCE(p_president_phone, '')), '')
    )
    ON CONFLICT (municipality_id, membership_year)
    DO UPDATE SET
      secretary_name = EXCLUDED.secretary_name,
      secretary_phone = EXCLUDED.secretary_phone,
      president_name = EXCLUDED.president_name,
      president_phone = EXCLUDED.president_phone
    RETURNING * INTO v_unit;
  END IF;

  RETURN jsonb_build_object(
    'municipality', to_jsonb(v_muni),
    'membership_record', to_jsonb(v_record),
    'unit_committee', CASE WHEN v_unit.id IS NOT NULL THEN to_jsonb(v_unit) ELSE NULL END
  );
END;
$$;

-- Grant explicit table & function privileges to service_role
GRANT USAGE ON SCHEMA public TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.districts,
  public.municipalities,
  public.membership_records,
  public.unit_committees,
  public.district_committees
TO service_role;

-- Restrict RPC execution to service_role and authenticated admins only
REVOKE EXECUTE ON FUNCTION public.create_municipality_with_details FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.update_municipality_with_details FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_municipality_with_details TO service_role;
GRANT EXECUTE ON FUNCTION public.update_municipality_with_details TO service_role;
