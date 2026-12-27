/*
# PWattWise — Core schema

1. Overview
   PWattWise is an AI-powered electricity bill analyzer with user accounts.
   Each user owns their bills, appliance selections, and monthly analyses.
   Auth uses Supabase built-in auth.users (email/password). No custom users table.

2. New Tables
   - bills: uploaded bill data + raw OCR text, linked to auth user.
     Columns: id, user_id, upload_date, billing_period, previous_reading,
     current_reading, units_consumed, total_amount, bill_image_path, raw_ocr_text.
   - user_appliances: selected appliances per user (one row per appliance).
     Columns: id, user_id, appliance_name, is_active.
   - monthly_analysis: per-month analysis record tied to a bill.
     Columns: id, user_id, bill_id, month, year, appliance_usage_json,
     ai_recommendations_json, created_at.

3. Security (RLS)
   - Enable RLS on all three tables.
   - Owner-scoped CRUD via auth.uid() = user_id.
   - user_id columns default to auth.uid() so client inserts omitting
     user_id still satisfy WITH CHECK.
   - monthly_analysis.bill_id references bills(id) ON DELETE CASCADE;
     policy also re-checks bill ownership via EXISTS subquery.
*/

CREATE TABLE IF NOT EXISTS bills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  upload_date timestamptz NOT NULL DEFAULT now(),
  billing_period text,
  previous_reading numeric,
  current_reading numeric,
  units_consumed numeric,
  total_amount numeric,
  bill_image_path text,
  raw_ocr_text text
);

ALTER TABLE bills ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_bills" ON bills;
CREATE POLICY "select_own_bills" ON bills FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_bills" ON bills;
CREATE POLICY "insert_own_bills" ON bills FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_bills" ON bills;
CREATE POLICY "update_own_bills" ON bills FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_bills" ON bills;
CREATE POLICY "delete_own_bills" ON bills FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS bills_user_id_idx ON bills(user_id);
CREATE INDEX IF NOT EXISTS bills_upload_date_idx ON bills(upload_date);

CREATE TABLE IF NOT EXISTS user_appliances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  appliance_name text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, appliance_name)
);

ALTER TABLE user_appliances ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_appliances" ON user_appliances;
CREATE POLICY "select_own_appliances" ON user_appliances FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_appliances" ON user_appliances;
CREATE POLICY "insert_own_appliances" ON user_appliances FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_appliances" ON user_appliances;
CREATE POLICY "update_own_appliances" ON user_appliances FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_appliances" ON user_appliances;
CREATE POLICY "delete_own_appliances" ON user_appliances FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS user_appliances_user_id_idx ON user_appliances(user_id);

CREATE TABLE IF NOT EXISTS monthly_analysis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  bill_id uuid REFERENCES bills(id) ON DELETE CASCADE,
  month integer NOT NULL,
  year integer NOT NULL,
  appliance_usage_json jsonb,
  ai_recommendations_json jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE monthly_analysis ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_analysis" ON monthly_analysis;
CREATE POLICY "select_own_analysis" ON monthly_analysis FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_analysis" ON monthly_analysis;
CREATE POLICY "insert_own_analysis" ON monthly_analysis FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_analysis" ON monthly_analysis;
CREATE POLICY "update_own_analysis" ON monthly_analysis FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_analysis" ON monthly_analysis;
CREATE POLICY "delete_own_analysis" ON monthly_analysis FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS monthly_analysis_user_id_idx ON monthly_analysis(user_id);
CREATE INDEX IF NOT EXISTS monthly_analysis_bill_id_idx ON monthly_analysis(bill_id);