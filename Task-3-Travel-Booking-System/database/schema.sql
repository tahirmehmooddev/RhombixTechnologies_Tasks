-- TripNest logical relational schema.
-- The runnable prototype uses a lightweight JSON file store in /storage so it can run
-- without a separate database service. This SQL schema documents the normalized model
-- for a production migration to PostgreSQL or another relational database.

CREATE TABLE users (
  id UUID PRIMARY KEY,
  name VARCHAR(70) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE sessions (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE airports (
  id UUID PRIMARY KEY,
  iata CHAR(3) NOT NULL UNIQUE,
  name VARCHAR(160) NOT NULL,
  city VARCHAR(100) NOT NULL,
  country VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_airports_iata_format CHECK (iata ~ '^[A-Z]{3}$')
);

CREATE TABLE destinations (
  id VARCHAR(8) PRIMARY KEY,
  city VARCHAR(100) NOT NULL,
  country VARCHAR(100) NOT NULL,
  airport_name VARCHAR(150),
  airport_code CHAR(3) NOT NULL UNIQUE,
  tag VARCHAR(60),
  description TEXT,
  image_url TEXT,
  alt_text TEXT
);

CREATE TABLE flight_catalogue (
  id VARCHAR(40) PRIMARY KEY,
  origin_code CHAR(3) NOT NULL REFERENCES airports(iata),
  destination_code CHAR(3) NOT NULL REFERENCES airports(iata),
  airline VARCHAR(100) NOT NULL,
  flight_number VARCHAR(20) NOT NULL,
  departure_time TIME NOT NULL,
  arrival_time TIME NOT NULL,
  duration_label VARCHAR(30),
  stops_label VARCHAR(40),
  cabin VARCHAR(40),
  sample_price_aed NUMERIC(12, 2) NOT NULL CHECK (sample_price_aed >= 0),
  CONSTRAINT chk_flight_different_airports CHECK (origin_code <> destination_code)
);

CREATE TABLE hotel_catalogue (
  id VARCHAR(40) PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  city VARCHAR(100) NOT NULL,
  country VARCHAR(100) NOT NULL,
  area VARCHAR(120),
  rating NUMERIC(2, 1),
  sample_nightly_price_aed NUMERIC(12, 2) NOT NULL CHECK (sample_nightly_price_aed >= 0),
  image_url TEXT,
  amenities JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE bookings (
  id UUID PRIMARY KEY,
  reference VARCHAR(20) NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_type VARCHAR(10) NOT NULL CHECK (item_type IN ('flight', 'hotel')),
  catalogue_item_id VARCHAR(40) NOT NULL,
  item_name VARCHAR(180) NOT NULL,
  route_or_city VARCHAR(180) NOT NULL,
  travel_details JSONB NOT NULL,
  total_aed NUMERIC(12, 2) NOT NULL CHECK (total_aed >= 0),
  status VARCHAR(40) NOT NULL,
  payment_status VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  cancelled_at TIMESTAMPTZ
);

CREATE INDEX idx_airports_iata ON airports(iata);
CREATE INDEX idx_airports_city_lower ON airports(LOWER(city));
CREATE INDEX idx_airports_country_lower ON airports(LOWER(country));
CREATE INDEX idx_airports_name_lower ON airports(LOWER(name));
CREATE INDEX idx_bookings_user_created ON bookings(user_id, created_at DESC);
CREATE INDEX idx_sessions_user_expiry ON sessions(user_id, expires_at);
