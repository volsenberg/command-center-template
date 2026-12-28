-- Command Center Template — Portable SQLite Schema
-- Designed for multi-year geospatial operations, budget vs. actual tracking,
-- 3D flow arcs, contract performance, and geo-referenced field sites.

PRAGMA foreign_keys = ON;

-- 1. Program Allocations & Spending (Office / Administrative View)
CREATE TABLE IF NOT EXISTS program_allocations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fiscal_year TEXT NOT NULL,
  is_supporting INTEGER NOT NULL DEFAULT 0,

  agency_code TEXT NOT NULL,
  agency_name TEXT NOT NULL,
  unit_code TEXT NOT NULL,
  unit_name TEXT NOT NULL,

  province_code TEXT NOT NULL,
  province_name TEXT NOT NULL,
  district_code TEXT NOT NULL DEFAULT '00',
  district_name TEXT NOT NULL DEFAULT '',

  program_code TEXT NOT NULL,
  program_name TEXT NOT NULL,
  category TEXT NOT NULL,
  output_code TEXT NOT NULL,
  output_name TEXT NOT NULL,
  output_unit TEXT,

  budget_amount INTEGER NOT NULL DEFAULT 0,
  held_amount INTEGER NOT NULL DEFAULT 0,
  actual_amount INTEGER NOT NULL DEFAULT 0,
  refund_amount INTEGER NOT NULL DEFAULT 0,

  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_alloc_year_prog
  ON program_allocations (fiscal_year, is_supporting, program_name);

CREATE INDEX IF NOT EXISTS idx_alloc_year_prov_dist
  ON program_allocations (fiscal_year, province_code, district_code);

CREATE INDEX IF NOT EXISTS idx_alloc_year_agency
  ON program_allocations (fiscal_year, agency_code);

-- 2. Program Physical Output KPIs
CREATE TABLE IF NOT EXISTS program_indicators (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fiscal_year TEXT NOT NULL,
  program_name TEXT NOT NULL,
  indicator_name TEXT NOT NULL,
  unit TEXT NOT NULL,
  target_value REAL NOT NULL DEFAULT 0,
  achieved_value REAL NOT NULL DEFAULT 0,
  budget_amount INTEGER NOT NULL DEFAULT 0,
  actual_amount INTEGER NOT NULL DEFAULT 0,
  refund_amount INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_ind_year_prog
  ON program_indicators (fiscal_year, program_name);

-- 3. Contract Performance Summaries (Province & District)
CREATE TABLE IF NOT EXISTS contract_summaries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fiscal_year TEXT NOT NULL,
  province_code TEXT NOT NULL,
  district_code TEXT NOT NULL DEFAULT '00',
  district_name TEXT NOT NULL DEFAULT '',
  contract_count INTEGER NOT NULL DEFAULT 0,
  contract_amount INTEGER NOT NULL DEFAULT 0,
  disbursed_amount INTEGER NOT NULL DEFAULT 0,
  outstanding_amount INTEGER NOT NULL DEFAULT 0,
  on_time_count INTEGER NOT NULL DEFAULT 0,
  pending_count INTEGER NOT NULL DEFAULT 0,
  delayed_count INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_contract_year_prov_dist
  ON contract_summaries (fiscal_year, province_code, district_code);

-- 4. National Funding Sources
CREATE TABLE IF NOT EXISTS funding_sources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fiscal_year TEXT NOT NULL,
  source_name TEXT NOT NULL,
  budget_amount INTEGER NOT NULL DEFAULT 0,
  actual_amount INTEGER NOT NULL DEFAULT 0,
  held_amount INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_funding_year
  ON funding_sources (fiscal_year);

-- 5. Field Deployments (Physical Impact & Cross-Province 3D Flow Arcs)
CREATE TABLE IF NOT EXISTS field_deployments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fiscal_year TEXT NOT NULL,
  is_supporting INTEGER NOT NULL DEFAULT 0,
  program_code TEXT NOT NULL,
  program_name TEXT NOT NULL,
  category TEXT NOT NULL,
  output_code TEXT NOT NULL,
  agency_code TEXT NOT NULL,
  agency_name TEXT NOT NULL,

  source_province_code TEXT NOT NULL DEFAULT '01',
  province_code TEXT NOT NULL,
  province_name TEXT NOT NULL,
  district_code TEXT NOT NULL DEFAULT '00',
  district_name TEXT NOT NULL DEFAULT '',

  unit_count INTEGER NOT NULL DEFAULT 1,
  actual_amount INTEGER NOT NULL DEFAULT 0,
  beneficiary_count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_field_year_prog
  ON field_deployments (fiscal_year, is_supporting, program_name);

CREATE INDEX IF NOT EXISTS idx_field_year_prov_dist
  ON field_deployments (fiscal_year, province_code, district_code);

-- 6. Geo-Referenced Field Sites (POI Markers & Verification Cards)
CREATE TABLE IF NOT EXISTS field_sites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fiscal_year TEXT NOT NULL DEFAULT '2026',
  program_code TEXT NOT NULL,
  program_name TEXT NOT NULL,
  site_name TEXT NOT NULL,
  site_type TEXT NOT NULL DEFAULT 'facility',
  province_code TEXT NOT NULL,
  province_name TEXT NOT NULL,
  district_code TEXT NOT NULL DEFAULT '00',
  district_name TEXT NOT NULL DEFAULT '',
  address TEXT,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'Operational',
  inspection_date TEXT,
  output_code TEXT,
  output_name TEXT,
  estimated_value INTEGER,
  beneficiary_capacity INTEGER,
  photo_url TEXT,
  thumbnail_url TEXT
);

CREATE INDEX IF NOT EXISTS idx_sites_prov_dist
  ON field_sites (province_code, district_code);

CREATE INDEX IF NOT EXISTS idx_sites_prog
  ON field_sites (program_name);
