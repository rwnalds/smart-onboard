-- Migration: Add Organizations and refactor to organization-based structure
-- This migration transforms the app from user-based to organization-based

-- Step 1: Create organizations table
CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS organizations_slug_idx ON organizations(slug);

-- Step 2: Create organization members table (many-to-many with roles)
CREATE TABLE IF NOT EXISTS organization_members (
  id SERIAL PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  UNIQUE(organization_id, user_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS organization_members_org_user_idx ON organization_members(organization_id, user_id);
CREATE INDEX IF NOT EXISTS organization_members_user_id_idx ON organization_members(user_id);
CREATE INDEX IF NOT EXISTS organization_members_org_id_idx ON organization_members(organization_id);

-- Step 3: Add organization_id to agency_configs (keep user_id temporarily for data migration)
ALTER TABLE agency_configs ADD COLUMN IF NOT EXISTS organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE;

-- Step 4: Add organization_id to submissions (keep user_id temporarily for data migration)
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE;

-- Step 5: Migrate existing data
-- For each user with an agency config, create an organization and migrate their data
DO $$
DECLARE
  user_record RECORD;
  new_org_id TEXT;
  org_slug TEXT;
BEGIN
  -- Loop through all users with agency configs
  FOR user_record IN
    SELECT DISTINCT ac.user_id, u.name, u.email
    FROM agency_configs ac
    JOIN users u ON u.id = ac.user_id
  LOOP
    -- Generate organization ID and slug
    new_org_id := gen_random_uuid()::text;
    org_slug := LOWER(REGEXP_REPLACE(
      COALESCE(user_record.name, SPLIT_PART(user_record.email, '@', 1)) || '-' || SUBSTRING(MD5(RANDOM()::TEXT) FROM 1 FOR 8),
      '[^a-z0-9]+', '-', 'g'
    ));
    org_slug := TRIM(BOTH '-' FROM org_slug);

    -- Create organization
    INSERT INTO organizations (id, name, slug, created_at, updated_at)
    VALUES (
      new_org_id,
      COALESCE(user_record.name, SPLIT_PART(user_record.email, '@', 1)) || '''s Organization',
      org_slug,
      CURRENT_TIMESTAMP,
      CURRENT_TIMESTAMP
    )
    ON CONFLICT (slug) DO NOTHING;

    -- Add user as owner of the organization
    INSERT INTO organization_members (organization_id, user_id, role, created_at)
    VALUES (new_org_id, user_record.user_id, 'owner', CURRENT_TIMESTAMP)
    ON CONFLICT (organization_id, user_id) DO NOTHING;

    -- Update agency_configs to reference the new organization
    UPDATE agency_configs
    SET organization_id = new_org_id
    WHERE user_id = user_record.user_id AND organization_id IS NULL;

    -- Update submissions to reference the new organization
    UPDATE submissions
    SET organization_id = new_org_id
    WHERE user_id = user_record.user_id AND organization_id IS NULL;
  END LOOP;
END $$;

-- Step 6: Make organization_id NOT NULL now that data is migrated
ALTER TABLE agency_configs ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE submissions ALTER COLUMN organization_id SET NOT NULL;

-- Step 7: Drop old user_id columns and constraints
ALTER TABLE agency_configs DROP CONSTRAINT IF EXISTS agency_configs_user_id_fkey;
DROP INDEX IF EXISTS idx_agency_configs_user_id;
ALTER TABLE agency_configs DROP COLUMN IF EXISTS user_id;

ALTER TABLE submissions DROP CONSTRAINT IF EXISTS submissions_user_id_fkey;
DROP INDEX IF EXISTS idx_submissions_user_id;
ALTER TABLE submissions DROP COLUMN IF EXISTS user_id;

-- Step 8: Remove old slug column from agency_configs (slug is now on organizations)
ALTER TABLE agency_configs DROP COLUMN IF EXISTS slug;

-- Step 9: Create new indexes for organization-based queries
CREATE UNIQUE INDEX IF NOT EXISTS agency_configs_organization_id_idx ON agency_configs(organization_id);
CREATE INDEX IF NOT EXISTS submissions_organization_id_idx ON submissions(organization_id);
CREATE INDEX IF NOT EXISTS submissions_created_at_idx ON submissions(created_at);

-- Step 10: Add updated_at trigger for organizations
CREATE TRIGGER IF NOT EXISTS update_organizations_updated_at
BEFORE UPDATE ON organizations
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();
