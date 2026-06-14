-- Schema definition for Sales Analytics Dashboard
-- Targeting PostgreSQL

-- Drop tables if they exist (for easy resetting)
DROP TABLE IF EXISTS fact_sales CASCADE;
DROP TABLE IF EXISTS dim_product CASCADE;
DROP TABLE IF EXISTS dim_entity CASCADE;
DROP TABLE IF EXISTS dim_date CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Authentication Users Table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Dimension: Date
CREATE TABLE dim_date (
    clndr_dt_key INTEGER PRIMARY KEY,
    clndr_dt DATE UNIQUE NOT NULL,
    yr_num INTEGER NOT NULL,
    mth_num INTEGER NOT NULL,
    mth_name VARCHAR(50) NOT NULL,
    mth_shrt_name VARCHAR(10) NOT NULL,
    qtr_num INTEGER NOT NULL,
    wk_of_yr_num INTEGER NOT NULL,
    fiscl_yr_num INTEGER NOT NULL,
    fiscl_qtr_num INTEGER NOT NULL,
    fiscl_prd_name VARCHAR(50) NOT NULL,
    fiscl_prd_num INTEGER NOT NULL,
    day_name VARCHAR(50) NOT NULL,
    is_wkday BOOLEAN NOT NULL
);

-- Dimension: Entity (Geographies)
CREATE TABLE dim_entity (
    entity_code VARCHAR(50) PRIMARY KEY,
    entity_name VARCHAR(255) NOT NULL,
    country VARCHAR(100) NOT NULL,
    region VARCHAR(100) NOT NULL,
    cluster VARCHAR(100) NOT NULL
);

-- Dimension: Product Hierarchy
CREATE TABLE dim_product (
    sku VARCHAR(100) PRIMARY KEY,
    sku_description VARCHAR(255) NOT NULL,
    franchise VARCHAR(100) NOT NULL,
    business_unit VARCHAR(100) NOT NULL,
    segment VARCHAR(100) NOT NULL,
    subsegment1 VARCHAR(100),
    subsegment2 VARCHAR(100),
    brand_family VARCHAR(100) NOT NULL,
    product VARCHAR(255) NOT NULL,
    subproduct1 VARCHAR(255),
    subproduct2 VARCHAR(255),
    subproduct3 VARCHAR(255)
);

-- Fact: Sales Transactions
CREATE TABLE fact_sales (
    sales_id SERIAL PRIMARY KEY,
    date_key INTEGER NOT NULL REFERENCES dim_date(clndr_dt_key) ON DELETE CASCADE,
    entity_code VARCHAR(50) NOT NULL REFERENCES dim_entity(entity_code) ON DELETE CASCADE,
    sku VARCHAR(100) NOT NULL REFERENCES dim_product(sku) ON DELETE CASCADE,
    quantity INTEGER NOT NULL CHECK (quantity >= 0),
    sales_amount NUMERIC(15, 2) NOT NULL CHECK (sales_amount >= 0),
    cost_amount NUMERIC(15, 2) NOT NULL CHECK (cost_amount >= 0),
    margin_amount NUMERIC(15, 2) NOT NULL
);

-- Indexes for performance optimization on dimensions
CREATE INDEX idx_dim_date_clndr_dt ON dim_date(clndr_dt);
CREATE INDEX idx_dim_date_fiscl_yr ON dim_date(fiscl_yr_num);
CREATE INDEX idx_dim_entity_region ON dim_entity(region);
CREATE INDEX idx_dim_entity_country ON dim_entity(country);
CREATE INDEX idx_dim_product_franchise ON dim_product(franchise);
CREATE INDEX idx_dim_product_brand ON dim_product(brand_family);

-- Indexes for performance optimization on fact table queries
CREATE INDEX idx_fact_sales_date_key ON fact_sales(date_key);
CREATE INDEX idx_fact_sales_entity ON fact_sales(entity_code);
CREATE INDEX idx_fact_sales_sku ON fact_sales(sku);
CREATE INDEX idx_fact_sales_composite ON fact_sales(date_key, entity_code, sku);
