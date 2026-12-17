
-- ============================================
-- CarePoint - Healthcare & Patient Services Portal
-- Database Setup
-- ============================================

-- Create the database if it does not already exist
CREATE DATABASE IF NOT EXISTS carepoint
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

-- Select the CarePoint database
USE carepoint;


-- ============================================
-- 1. Doctors Table
-- Stores information about hospital doctors
-- ============================================

CREATE TABLE IF NOT EXISTS doctors (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(120) NOT NULL,
    specialty VARCHAR(100) NOT NULL,
    credentials VARCHAR(120) NOT NULL,
    experience_years INT NOT NULL,
    rating DECIMAL(2,1) NOT NULL DEFAULT 5.0,
    bio VARCHAR(500) NOT NULL,
    color VARCHAR(16) NOT NULL DEFAULT '#dcefe9',
    active BOOLEAN NOT NULL DEFAULT TRUE
);


-- ============================================
-- 2. Patients Table
-- Stores registered patient information
-- ============================================

CREATE TABLE IF NOT EXISTS patients (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(140) NOT NULL,
    email VARCHAR(190) NOT NULL UNIQUE,
    phone VARCHAR(30) NOT NULL,
    date_of_birth DATE NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- ============================================
-- 3. Appointments Table
-- Stores doctor appointment bookings
-- ============================================

CREATE TABLE IF NOT EXISTS appointments (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    patient_id BIGINT NOT NULL,
    doctor_id BIGINT NOT NULL,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    reason VARCHAR(400) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'BOOKED',

    -- Keep the slot active only while the appointment is booked
    active_slot TINYINT
        GENERATED ALWAYS AS (
            IF(status = 'BOOKED', 1, NULL)
        ) STORED,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Connect appointments with their patients and doctors
    CONSTRAINT fk_appt_patient
        FOREIGN KEY (patient_id) REFERENCES patients(id),

    CONSTRAINT fk_appt_doctor
        FOREIGN KEY (doctor_id) REFERENCES doctors(id),

    -- Prevent two active bookings for the same doctor and time slot
    CONSTRAINT uq_doctor_slot
        UNIQUE (doctor_id, appointment_date, appointment_time, active_slot)
);


-- ============================================
-- 4. Medical Records Table
-- Stores patient medical history and reports
-- ============================================

CREATE TABLE IF NOT EXISTS medical_records (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    patient_id BIGINT NOT NULL,
    record_type VARCHAR(80) NOT NULL,
    title VARCHAR(160) NOT NULL,
    summary VARCHAR(1000) NOT NULL,
    recorded_at DATE NOT NULL,
    provider_name VARCHAR(120) NOT NULL,

    -- Link each medical record to its patient
    CONSTRAINT fk_record_patient
        FOREIGN KEY (patient_id) REFERENCES patients(id),

    -- Helps retrieve a patient's records by date
    INDEX idx_records_patient_date (patient_id, recorded_at)
);


-- ============================================
-- 5. Health Conditions Table
-- Stores information about common health conditions
-- ============================================

CREATE TABLE IF NOT EXISTS conditions (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(140) NOT NULL,
    category VARCHAR(100) NOT NULL,
    summary VARCHAR(500) NOT NULL,
    guidance VARCHAR(500) NOT NULL
);


-- ============================================
-- 6. Hospital Services Table
-- Stores available hospital services and timings
-- ============================================

CREATE TABLE IF NOT EXISTS services (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(120) NOT NULL,
    description VARCHAR(400) NOT NULL,
    icon VARCHAR(20) NOT NULL,
    hours VARCHAR(100) NOT NULL
);


-- ============================================
-- 7. Sample Doctors
-- Add sample doctors only if they do not exist
-- ============================================

INSERT INTO doctors (
    name, specialty, credentials, experience_years,
    rating, bio, color
)
SELECT
    'Amelia Carter',
    'Cardiology',
    'MD, FACC',
    14,
    4.9,
    'Focused on preventive heart health and thoughtful, patient-first care.',
    '#dcefe9'
WHERE NOT EXISTS (
    SELECT 1 FROM doctors
    WHERE name = 'Amelia Carter'
);


INSERT INTO doctors (
    name, specialty, credentials, experience_years,
    rating, bio, color
)
SELECT
    'James Wilson',
    'Neurology',
    'MD, FAAN',
    11,
    4.8,
    'Helping patients find clarity and confidence through expert neurological care.',
    '#efe8df'
WHERE NOT EXISTS (
    SELECT 1 FROM doctors
    WHERE name = 'James Wilson'
);


INSERT INTO doctors (
    name, specialty, credentials, experience_years,
    rating, bio, color
)
SELECT
    'Priya Mehta',
    'Pediatrics',
    'MD, FAAP',
    9,
    5.0,
    'Warm, evidence-based care for children and the people who love them.',
    '#f0e9f2'
WHERE NOT EXISTS (
    SELECT 1 FROM doctors
    WHERE name = 'Priya Mehta'
);


INSERT INTO doctors (
    name, specialty, credentials, experience_years,
    rating, bio, color
)
SELECT
    'Daniel Kim',
    'Orthopedics',
    'MD, FAAOS',
    16,
    4.9,
    'Supporting movement, recovery, and the return to the activities you enjoy.',
    '#e7edf6'
WHERE NOT EXISTS (
    SELECT 1 FROM doctors
    WHERE name = 'Daniel Kim'
);


-- ============================================
-- 8. Sample Health Conditions
-- Add common health conditions to the database
-- ============================================

INSERT INTO conditions (name, category, summary, guidance)
SELECT
    'Hypertension',
    'Heart health',
    'High blood pressure often has no symptoms and can raise the risk of heart disease.',
    'A clinician can confirm a diagnosis and create a plan. Seek urgent care for severe symptoms.'
WHERE NOT EXISTS (
    SELECT 1 FROM conditions
    WHERE name = 'Hypertension'
);


INSERT INTO conditions (name, category, summary, guidance)
SELECT
    'Migraine',
    'Neurology',
    'A migraine can cause recurring moderate to severe headache and sensitivity to light or sound.',
    'A clinician can help assess recurring headaches and discuss treatment options.'
WHERE NOT EXISTS (
    SELECT 1 FROM conditions
    WHERE name = 'Migraine'
);


INSERT INTO conditions (name, category, summary, guidance)
SELECT
    'Seasonal allergies',
    'Allergy care',
    'Seasonal allergies are immune responses to airborne pollen and other triggers.',
    'Discuss persistent symptoms or medicines with a qualified healthcare professional.'
WHERE NOT EXISTS (
    SELECT 1 FROM conditions
    WHERE name = 'Seasonal allergies'
);


INSERT INTO conditions (name, category, summary, guidance)
SELECT
    'Type 2 diabetes',
    'Endocrinology',
    'Type 2 diabetes affects how the body regulates blood sugar.',
    'Routine medical care and testing can help guide an individual care plan.'
WHERE NOT EXISTS (
    SELECT 1 FROM conditions
    WHERE name = 'Type 2 diabetes'
);


-- ============================================
-- 9. Sample Hospital Services
-- Add the services displayed on the portal
-- ============================================

INSERT INTO services (name, description, icon, hours)
SELECT
    'Emergency care',
    'Round-the-clock care when every moment matters.',
    '✚',
    'Open 24 hours'
WHERE NOT EXISTS (
    SELECT 1 FROM services
    WHERE name = 'Emergency care'
);


INSERT INTO services (name, description, icon, hours)
SELECT
    'Imaging & radiology',
    'Advanced scans with a compassionate team.',
    '◉',
    'Mon–Sat, 7am–8pm'
WHERE NOT EXISTS (
    SELECT 1 FROM services
    WHERE name = 'Imaging & radiology'
);


INSERT INTO services (name, description, icon, hours)
SELECT
    'Laboratory',
    'Reliable testing with clear, timely results.',
    '⚗',
    'Mon–Sat, 6am–6pm'
WHERE NOT EXISTS (
    SELECT 1 FROM services
    WHERE name = 'Laboratory'
);


-- ============================================
-- Database setup completed
-- ============================================
