from ETL.Truncate import truncate_tables, TABLES
from ETL.mock_ETL_backfill import run_mock, YESTERDAY
from pool import get_conn

def data_is_current():
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            for table in TABLES:
                cur.execute(f"SELECT MAX(date) FROM {table}")
                if str(cur.fetchone()[0])[:10] != YESTERDAY.isoformat():
                    return False
        return True
    finally:
        conn.close()

def sync():
    if data_is_current():
        print("Data already up to date, skipping sync")
        return
    truncate_tables()
    run_mock(mode="backfill")

if __name__ == "__main__":
    sync()
