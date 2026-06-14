import os
import sys
import argparse
import datetime
import random
import sqlite3
import pandas as pd
import psycopg2
from psycopg2.extras import execute_values

def load_env(env_path):
    env = {}
    if os.path.exists(env_path):
        with open(env_path, 'r') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    k, v = line.split('=', 1)
                    env[k.strip()] = v.strip()
    return env

# Load environment
backend_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
env = load_env(os.path.join(backend_dir, '.env'))

DB_TYPE = env.get('DB_TYPE', 'sqlite')
SQLITE_DB_PATH = env.get('SQLITE_DB_PATH', './sales_analytics.db')

# Resolve sqlite path relative to backend dir
if not os.path.isabs(SQLITE_DB_PATH):
    SQLITE_DB_PATH = os.path.abspath(os.path.join(backend_dir, SQLITE_DB_PATH))

def get_db_connection():
    if DB_TYPE == 'postgres':
        conn = psycopg2.connect(
            host=env.get('DB_HOST', 'localhost'),
            port=env.get('DB_PORT', '5432'),
            user=env.get('DB_USER', 'postgres'),
            password=env.get('DB_PASSWORD', 'postgrespassword'),
            database=env.get('DB_NAME', 'sales_analytics')
        )
        return conn
    else:
        # SQLite
        os.makedirs(os.path.dirname(SQLITE_DB_PATH), exist_ok=True)
        conn = sqlite3.connect(SQLITE_DB_PATH)
        conn.row_factory = sqlite3.Row
        return conn

def execute_batch(conn, query, data):
    cursor = conn.cursor()
    if DB_TYPE == 'postgres':
        # Postgres optimized bulk insert
        execute_values(cursor, query, data)
    else:
        # SQLite bulk insert
        # Convert PG style values ($1, $2) to SQLite (?)
        sqlite_query = query.replace('%s', '?')
        cursor.executemany(sqlite_query, data)
    conn.commit()

def run_sql_schema(conn, schema_path):
    print(f"Applying schema from {schema_path}...")
    with open(schema_path, 'r') as f:
        schema_sql = f.read()
    
    cursor = conn.cursor()
    if DB_TYPE == 'postgres':
        cursor.execute(schema_sql)
    else:
        # For sqlite, we run schema statements individually or let sqlite3 execute script
        cursor.executescript(schema_sql)
    conn.commit()
    print("Schema applied successfully.")

def import_calendar(conn, file_path):
    print(f"Importing Calendar table from {file_path}...")
    df = pd.read_excel(file_path)
    print(f"Loaded {len(df)} rows.")

    # Clean dates and convert to expected types
    data = []
    for _, row in df.iterrows():
        # clndr_dt parsing
        dt_val = row['CLNDR_DT']
        if isinstance(dt_val, str):
            dt = datetime.datetime.strptime(dt_val.split(' ')[0], '%Y-%m-%d').date()
        elif hasattr(dt_val, 'date'):
            dt = dt_val.date()
        else:
            dt = pd.to_datetime(dt_val).date()

        # is_wkday mapping
        wkday = str(row['IS_WKDAY']).upper()
        is_wkday = True if wkday in ['Y', 'YES', 'TRUE', '1'] else False
        if DB_TYPE == 'sqlite':
            is_wkday = 1 if is_wkday else 0

        data.append((
            int(row['CLNDR_DT_KEY']),
            str(dt),
            int(row['YR_NUM']),
            int(row['MTH_NUM']),
            str(row['MTH_NAME']),
            str(row['MTH_SHRT_NAME']),
            int(row['QTR_NUM']),
            int(row['WK_OF_YR_NUM']),
            int(row['FISCL_YR_NUM']),
            int(row['FISCL_QTR_NUM']),
            str(row['FISCL_PRD_NAME']),
            int(row['FISCL_PRD_NUM']),
            str(row['DAY_NAME']),
            is_wkday
        ))

    cursor = conn.cursor()
    # Truncate
    cursor.execute("DELETE FROM dim_date")
    conn.commit()

    query = """
        INSERT INTO dim_date (
            clndr_dt_key, clndr_dt, yr_num, mth_num, mth_name, mth_shrt_name, 
            qtr_num, wk_of_yr_num, fiscl_yr_num, fiscl_qtr_num, fiscl_prd_name, 
            fiscl_prd_num, day_name, is_wkday
        ) VALUES %s
    """ if DB_TYPE == 'postgres' else """
        INSERT INTO dim_date (
            clndr_dt_key, clndr_dt, yr_num, mth_num, mth_name, mth_shrt_name, 
            qtr_num, wk_of_yr_num, fiscl_yr_num, fiscl_qtr_num, fiscl_prd_name, 
            fiscl_prd_num, day_name, is_wkday
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """

    execute_batch(conn, query, data)
    print("Calendar table imported successfully.")
    return len(data)

def import_entities(conn, file_path):
    print(f"Importing Entity Mapping from {file_path}...")
    df = pd.read_excel(file_path)
    print(f"Loaded {len(df)} rows.")

    data = []
    for _, row in df.iterrows():
        data.append((
            str(row['Entity Code']).strip(),
            str(row['Entity Name']).strip(),
            str(row['Country']).strip(),
            str(row['2024 Region']).strip(),
            str(row['2024 Cluster']).strip()
        ))

    cursor = conn.cursor()
    cursor.execute("DELETE FROM dim_entity")
    conn.commit()

    query = """
        INSERT INTO dim_entity (
            entity_code, entity_name, country, region, cluster
        ) VALUES %s
    """ if DB_TYPE == 'postgres' else """
        INSERT INTO dim_entity (
            entity_code, entity_name, country, region, cluster
        ) VALUES (?, ?, ?, ?, ?)
    """

    execute_batch(conn, query, data)
    print("Entity Mapping imported successfully.")
    return len(data)

def import_products(conn, file_path):
    print(f"Importing Product Hierarchy from {file_path} (this might take a few seconds due to 514k rows)...")
    # Read xlsb using pyxlsb
    df = pd.read_excel(file_path, engine='pyxlsb')
    print(f"Loaded {len(df)} rows.")

    # Fill NA values
    df = df.fillna('')

    # Strip SKU whitespace and remove empty records
    df['SKU'] = df['SKU'].astype(str).str.strip()
    df = df[df['SKU'] != '']
    df = df.drop_duplicates(subset=['SKU'])
    print(f"Unique SKUs to import: {len(df)}")

    data = []
    for _, row in df.iterrows():
        data.append((
            str(row['SKU']).strip(),
            str(row['SKU_DESCRIPTION']).strip(),
            str(row['FRANCHISE']).strip(),
            str(row['BUSINESS_UNIT']).strip(),
            str(row['SEGMENT']).strip(),
            str(row['SUBSEGMENT1']).strip(),
            str(row['SUBSEGMENT2']).strip(),
            str(row['BRAND_FAMILY']).strip(),
            str(row['PRODUCT']).strip(),
            str(row['SUBPRODUCT1']).strip(),
            str(row['SUBPRODUCT2']).strip(),
            str(row['SUBPRODUCT3']).strip()
        ))

    cursor = conn.cursor()
    cursor.execute("DELETE FROM dim_product")
    conn.commit()

    query = """
        INSERT INTO dim_product (
            sku, sku_description, franchise, business_unit, segment, 
            subsegment1, subsegment2, brand_family, product, 
            subproduct1, subproduct2, subproduct3
        ) VALUES %s
    """ if DB_TYPE == 'postgres' else """
        INSERT INTO dim_product (
            sku, sku_description, franchise, business_unit, segment, 
            subsegment1, subsegment2, brand_family, product, 
            subproduct1, subproduct2, subproduct3
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """

    # For sqlite or postgres, inserting 514k records in chunks of 10,000 for safety
    chunk_size = 10000
    for i in range(0, len(data), chunk_size):
        chunk = data[i:i+chunk_size]
        execute_batch(conn, query, chunk)
        if (i // chunk_size) % 5 == 0 or i + chunk_size >= len(data):
            print(f"  Inserted {min(i + chunk_size, len(data))} / {len(data)} products...")

    print("Product Hierarchy imported successfully.")
    return len(data)

def generate_fact_sales(conn):
    print("Generating synthetic Sales facts (Fact_Sales)...")
    cursor = conn.cursor()
    
    # 1. Fetch dates
    cursor.execute("SELECT clndr_dt_key, clndr_dt FROM dim_date ORDER BY clndr_dt_key")
    dates = [(row[0], row[1]) for row in cursor.fetchall()]
    
    # 2. Fetch entities
    cursor.execute("SELECT entity_code FROM dim_entity")
    entities = [row[0] for row in cursor.fetchall()]

    # 3. Fetch products - select a subset of 200 representative SKUs for transactional sales
    # This prevents the sales table from becoming unnecessarily massive, but keeps it highly diverse.
    cursor.execute("""
        SELECT sku, franchise, brand_family 
        FROM dim_product 
        WHERE franchise != '' AND brand_family != ''
        LIMIT 300
    """)
    products_pool = [(row[0], row[1], row[2]) for row in cursor.fetchall()]
    
    if not dates or not entities or not products_pool:
        print("ERROR: Cannot generate facts. Dimension tables are empty.")
        return 0

    # Clean up fact table
    cursor.execute("DELETE FROM fact_sales")
    conn.commit()

    # Map typical unit prices to franchises to make it realistic
    franchise_prices = {
        'Orthopaedics': (300.0, 1500.0),
        'Sports Medicine': (150.0, 900.0),
        'ENT': (80.0, 500.0),
        'Advanced Wound Management': (20.0, 150.0)
    }

    sales_records = []
    
    # Set seed for reproducibility
    random.seed(42)

    print(f"Generating transactions for {len(dates)} days, across {len(entities)} countries, with {len(products_pool)} products...")
    
    # For each day, generate a random number of sales transactions (50 to 120 per day)
    for date_key, date_str in dates:
        num_transactions = random.randint(40, 100)
        
        for _ in range(num_transactions):
            entity = random.choice(entities)
            sku, franchise, brand = random.choice(products_pool)
            
            # Quantity
            quantity = random.randint(1, 15)
            
            # Unit price based on franchise
            price_range = franchise_prices.get(franchise, (50.0, 300.0))
            # Keep price consistent per product by hashing the SKU
            prod_seed = sum(ord(c) for c in sku)
            random.seed(prod_seed)
            unit_price = round(random.uniform(price_range[0], price_range[1]), 2)
            
            # Restore date-based random seed
            dt_seed = int(str(date_key)) + len(sales_records)
            random.seed(dt_seed)

            # Amounts
            sales_amount = round(quantity * unit_price, 2)
            
            # Cost and margin
            cost_pct = random.uniform(0.35, 0.60) # 35% to 60% COGS
            cost_amount = round(sales_amount * cost_pct, 2)
            margin_amount = round(sales_amount - cost_amount, 2)

            sales_records.append((
                date_key,
                entity,
                sku,
                quantity,
                sales_amount,
                cost_amount,
                margin_amount
            ))

    print(f"Generated {len(sales_records)} sales transactions. Seeding database...")
    
    query = """
        INSERT INTO fact_sales (
            date_key, entity_code, sku, quantity, sales_amount, cost_amount, margin_amount
        ) VALUES %s
    """ if DB_TYPE == 'postgres' else """
        INSERT INTO fact_sales (
            date_key, entity_code, sku, quantity, sales_amount, cost_amount, margin_amount
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
    """

    # Batch insert in chunks of 5000
    chunk_size = 5000
    for i in range(0, len(sales_records), chunk_size):
        chunk = sales_records[i:i+chunk_size]
        execute_batch(conn, query, chunk)
        if (i // chunk_size) % 5 == 0 or i + chunk_size >= len(sales_records):
            print(f"  Inserted {min(i + chunk_size, len(sales_records))} / {len(sales_records)} transactions...")

    # Seed Default Administrator
    # Pre-computed bcrypt hash of "admin123"
    admin_pw_hash = "$2a$10$X8m15gNlO7.Z1N54C4j2duuL3.j9o7D9k/p3pM1Z8i6XpW8Z9nI6."
    
    try:
        cursor.execute("DELETE FROM users WHERE username = 'admin'")
        cursor.execute(
            "INSERT INTO users (username, email, password_hash) VALUES (%s, %s, %s)" if DB_TYPE == 'postgres'
            else "INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)",
            ('admin', 'admin@dashboard.com', admin_pw_hash)
        )
        conn.commit()
        print("Default admin user created successfully (username: 'admin', password: 'admin123').")
    except Exception as e:
        print(f"Warning: could not seed default admin: {e}")

    print("Fact_Sales seeded successfully.")
    return len(sales_records)

def main():
    parser = argparse.ArgumentParser(description="Sales Analytics Data Ingest & Seeder")
    parser.add_argument('--init', action='store_true', help="Initialize schema tables")
    parser.add_argument('--seed', action='store_true', help="Run full database seed from local files")
    parser.add_argument('--file', type=str, help="Excel file path to import")
    parser.add_argument('--type', type=str, choices=['calendar', 'entity', 'product'], help="Data type of the file to import")
    
    args = parser.parse_args()
    
    if not (args.init or args.seed or (args.file and args.type)):
        parser.print_help()
        sys.exit(1)

    print(f"Starting database operation. Type: {DB_TYPE}")
    conn = get_db_connection()

    try:
        if args.init:
            if DB_TYPE == 'postgres':
                schema_path = os.path.join(os.path.dirname(backend_dir), 'database', 'schema.sql')
                run_sql_schema(conn, schema_path)
            else:
                # SQLite sets up via program script in config/db.ts, or we can run schema.sql adapted
                schema_path = os.path.join(os.path.dirname(backend_dir), 'database', 'schema.sql')
                # We can run it directly but we need to remove postgres constraints or parse them.
                # It's cleaner to let python execute our schemas.
                # Let's write the tables directly in sqlite
                cursor = conn.cursor()
                # Users
                cursor.execute("CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)")
                # Dim Date
                cursor.execute("CREATE TABLE IF NOT EXISTS dim_date (clndr_dt_key INTEGER PRIMARY KEY, clndr_dt TEXT UNIQUE NOT NULL, yr_num INTEGER NOT NULL, mth_num INTEGER NOT NULL, mth_name TEXT NOT NULL, mth_shrt_name TEXT NOT NULL, qtr_num INTEGER NOT NULL, wk_of_yr_num INTEGER NOT NULL, fiscl_yr_num INTEGER NOT NULL, fiscl_qtr_num INTEGER NOT NULL, fiscl_prd_name TEXT NOT NULL, fiscl_prd_num INTEGER NOT NULL, day_name TEXT NOT NULL, is_wkday INTEGER NOT NULL)")
                # Dim Entity
                cursor.execute("CREATE TABLE IF NOT EXISTS dim_entity (entity_code TEXT PRIMARY KEY, entity_name TEXT NOT NULL, country TEXT NOT NULL, region TEXT NOT NULL, cluster TEXT NOT NULL)")
                # Dim Product
                cursor.execute("CREATE TABLE IF NOT EXISTS dim_product (sku TEXT PRIMARY KEY, sku_description TEXT NOT NULL, franchise TEXT NOT NULL, business_unit TEXT NOT NULL, segment TEXT NOT NULL, subsegment1 TEXT, subsegment2 TEXT, brand_family TEXT NOT NULL, product TEXT NOT NULL, subproduct1 TEXT, subproduct2 TEXT, subproduct3 TEXT)")
                # Fact Sales
                cursor.execute("CREATE TABLE IF NOT EXISTS fact_sales (sales_id INTEGER PRIMARY KEY AUTOINCREMENT, date_key INTEGER NOT NULL, entity_code TEXT NOT NULL, sku TEXT NOT NULL, quantity INTEGER, sales_amount REAL, cost_amount REAL, margin_amount REAL)")
                # Indexes
                cursor.execute("CREATE INDEX IF NOT EXISTS idx_dim_date_clndr_dt ON dim_date(clndr_dt)")
                cursor.execute("CREATE INDEX IF NOT EXISTS idx_fact_sales_composite ON fact_sales(date_key, entity_code, sku)")
                conn.commit()
                print("SQLite tables initialized successfully.")

        if args.seed:
            source_dir = r"C:\Users\LENOVO\.gemini\antigravity\scratch\Case Study 1_Smith and nephew"
            calendar_path = os.path.join(source_dir, "Calendar Tbl.xlsx")
            entity_path = os.path.join(source_dir, "Entity Mapping.xlsx")
            product_path = os.path.join(source_dir, "Product Hierarchy.xlsb")

            # Validate files exist
            for path in [calendar_path, entity_path, product_path]:
                if not os.path.exists(path):
                    print(f"ERROR: Source file not found: {path}")
                    sys.exit(1)

            # Import dimension tables
            import_calendar(conn, calendar_path)
            import_entities(conn, entity_path)
            import_products(conn, product_path)
            
            # Generate facts
            generate_fact_sales(conn)
            print("Full database seeding completed successfully.")

        if args.file and args.type:
            if not os.path.exists(args.file):
                print(f"ERROR: File not found: {args.file}")
                sys.exit(1)
            
            if args.type == 'calendar':
                import_calendar(conn, args.file)
            elif args.type == 'entity':
                import_entities(conn, args.file)
            elif args.type == 'product':
                import_products(conn, args.file)
            
            # Regenerate/re-align facts if dimension data gets updated
            # For simplicity, we keep existing facts unless product/entity matches break
            print(f"Single file import of {args.type} completed successfully.")

    except Exception as e:
        print(f"ERROR: Database operation failed: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
    finally:
        conn.close()

if __name__ == '__main__':
    main()
