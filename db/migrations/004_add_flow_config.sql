-- Migration: Add flowConfig column to agency_configs table
-- This enables the visual flow builder feature for step-by-step onboarding

ALTER TABLE agency_configs ADD COLUMN IF NOT EXISTS flow_config JSONB;

-- Add comment to document the column
COMMENT ON COLUMN agency_configs.flow_config IS 'Visual flow builder configuration with blocks and edges defining the onboarding sequence';
