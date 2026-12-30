
from ETL.Truncate import truncate_tables
from ETL.mock_ETL_backfill import run_mock


def sync():
    print("\n========== STARTING SYNC ==========\n")

    try:
        print("[1/2] Truncating existing tables...")
        truncate_tables()

        print("\n[2/2] Running mock ETL backfill...")
        run_mock(mode="backfill")

        print("\n========== SYNC COMPLETED ==========\n")

    except Exception as e:
        print(f"\nSYNC FAILED: {e}")
        raise


if __name__ == "__main__":
    sync()
