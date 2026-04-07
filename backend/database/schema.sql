-- Autonomous Farm Decision Engine — PostgreSQL schema
-- Run: psql $DATABASE_URL -f database/schema.sql

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(255),
    latitude NUMERIC(10,8),
    longitude NUMERIC(11,8),
    location_name VARCHAR(255),
    farming_experience VARCHAR(32) DEFAULT 'beginner', -- 'beginner' or 'experienced'
    is_setup_completed BOOLEAN DEFAULT FALSE,
    preferred_lang VARCHAR(10) DEFAULT 'en',
    voice_enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS farms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    location VARCHAR(255),
    farm_type VARCHAR(64) DEFAULT 'field',
    field_area_ha NUMERIC(10,2),
    soil_type VARCHAR(128),
    irrigation_available BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS crops (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
    crop_name VARCHAR(128) NOT NULL,
    variety VARCHAR(128),
    sowing_date DATE,
    stage VARCHAR(64),
    status VARCHAR(32) DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS soil_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
    npk_json JSONB,
    ph NUMERIC(4,2),
    organic_matter_pct NUMERIC(5,2),
    report_text TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS daily_tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
    task_date DATE NOT NULL,
    title VARCHAR(512) NOT NULL,
    details TEXT,
    priority VARCHAR(32) DEFAULT 'normal',
    completed BOOLEAN DEFAULT FALSE,
    source VARCHAR(64) DEFAULT 'automation',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS disease_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
    crop_id UUID REFERENCES crops(id) ON DELETE SET NULL,
    image_path TEXT,
    yolo_predictions JSONB,
    severity_score INT,
    disease_label VARCHAR(255),
    treatment_advice TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS weather_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
    location VARCHAR(255),
    payload_json JSONB,
    logged_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
    kind VARCHAR(64),
    title VARCHAR(512),
    body TEXT,
    voice_text TEXT,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS harvest_predictions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    crop_id UUID REFERENCES crops(id) ON DELETE CASCADE,
    predicted_date DATE,
    confidence NUMERIC(5,2),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS farm_timelines (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farmer_id UUID REFERENCES users(id) ON DELETE SET NULL,
    date DATE NOT NULL,
    timeline_json JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS otps (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone VARCHAR(20) NOT NULL,
    otp_code VARCHAR(6) NOT NULL,
    attempts INT DEFAULT 0,
    max_attempts INT DEFAULT 3,
    expires_at TIMESTAMPTZ NOT NULL,
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cks_data (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    farm_size NUMERIC(10,2) DEFAULT 5,
    crop_type VARCHAR(128) DEFAULT 'Mixed',
    soil_health NUMERIC(6,2) DEFAULT 60,
    water_usage NUMERIC(6,2) DEFAULT 55,
    fertilizer_use NUMERIC(6,2) DEFAULT 60,
    carbon_saved NUMERIC(10,2) DEFAULT 0,
    cks_score INT DEFAULT 0,
    yearly_revenue NUMERIC(12,2) DEFAULT 0,
    subsidy_eligibility JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_daily_tasks_farm_date ON daily_tasks(farm_id, task_date);
CREATE INDEX IF NOT EXISTS idx_crops_farm ON crops(farm_id);
CREATE INDEX IF NOT EXISTS idx_notifications_farm ON notifications(farm_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_farm_timelines_farmer_date ON farm_timelines(farmer_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_otps_phone ON otps(phone);
CREATE INDEX IF NOT EXISTS idx_cks_user_created ON cks_data(user_id, created_at DESC);
