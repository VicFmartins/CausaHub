-- CausaHub - PostgreSQL Initialization Script
-- This runs once when the container is first created

-- Enable useful extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "unaccent";

-- Create schemas
CREATE SCHEMA IF NOT EXISTS causahub;

-- Set default search path
ALTER DATABASE causahub SET search_path TO causahub, public;

-- Log initialization
DO $$
BEGIN
  RAISE NOTICE 'CausaHub database initialized successfully';
  RAISE NOTICE 'Extensions: uuid-ossp, pgcrypto, unaccent';
  RAISE NOTICE 'Schema: causahub';
END $$;
