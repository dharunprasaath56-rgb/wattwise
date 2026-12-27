CREATE DATABASE IF NOT EXISTS wattwise
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE wattwise;

-- Keep these names aligned with server.js.
CREATE TABLE IF NOT EXISTS users (
  user_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user','admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS electricity_bills (
  bill_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  billing_month DATE NOT NULL,
  units_kwh DECIMAL(12,3) NOT NULL DEFAULT 0,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  due_date DATE NULL,
  raw_ocr_text MEDIUMTEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_electricity_bills_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  INDEX idx_electricity_bills_user_month (user_id, billing_month)
);

CREATE TABLE IF NOT EXISTS appliances (
  appliance_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  appliance_name VARCHAR(100) NOT NULL,
  power_watts DECIMAL(10,2) NOT NULL DEFAULT 0,
  hours_per_day DECIMAL(5,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_appliance (user_id, appliance_name),
  CONSTRAINT fk_appliances_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS devices (
  device_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  device_code VARCHAR(100) NOT NULL UNIQUE,
  device_name VARCHAR(120) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_devices_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS energy_readings (
  reading_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  appliance_id BIGINT UNSIGNED NULL,
  device_id VARCHAR(100) NULL,
  voltage DECIMAL(10,3) NULL,
  current_amp DECIMAL(10,4) NULL,
  power_watts DECIMAL(10,3) NOT NULL DEFAULT 0,
  frequency_hz DECIMAL(8,3) NULL,
  energy_kwh DECIMAL(12,5) NOT NULL DEFAULT 0,
  reading_source VARCHAR(40) NOT NULL DEFAULT 'manual',
  recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_readings_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_readings_appliance FOREIGN KEY (appliance_id) REFERENCES appliances(appliance_id) ON DELETE SET NULL,
  INDEX idx_readings_user_time (user_id, recorded_at),
  INDEX idx_readings_device (device_id)
);

CREATE TABLE IF NOT EXISTS recommendations (
  recommendation_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  appliance_id BIGINT UNSIGNED NULL,
  recommendation_text TEXT NOT NULL,
  estimated_savings_kwh DECIMAL(12,3) NOT NULL DEFAULT 0,
  estimated_savings_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_recommendations_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_recommendations_appliance FOREIGN KEY (appliance_id) REFERENCES appliances(appliance_id) ON DELETE SET NULL,
  INDEX idx_recommendations_user_date (user_id, created_at)
);
