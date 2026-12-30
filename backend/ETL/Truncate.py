import os
import psycopg2
from dotenv import load_dotenv

load_dotenv()

TABLES = [
    "conversions",
    "campaigns_daily",
    "ad_groups_daily",
    "keywords_daily",
    "search_terms_daily",
    "ads_daily",
]

def truncate_tables():
    conn = psycopg2.connect(os.getenv("DATABASE_URL"))

    try:
        with conn.cursor() as cur:
            for table in TABLES:
                cur.execute(f"TRUNCATE TABLE {table} CASCADE;")
                print(f"Truncated {table}")

        conn.commit()
        print("All tables truncated.")

    except Exception as e:
        conn.rollback()
        print(f"Error: {e}")
        raise

    finally:
        conn.close()