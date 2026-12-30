import threading
from dotenv import load_dotenv
from psycopg2.pool import ThreadedConnectionPool
import os
import psycopg2

load_dotenv()

SIZE = 5
_pool = ThreadedConnectionPool(SIZE, SIZE, os.getenv("DATABASE_URL"))
_free = threading.BoundedSemaphore(SIZE)

def _live_connection():
    for _ in range(SIZE):
        conn = _pool.getconn()
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT 1")
            conn.rollback()
            return conn
        except psycopg2.Error:
            _pool.putconn(conn, close=True)  
    return _pool.getconn()

class get_conn():
    def __init__(self):
        _free.acquire()
        try:
            self._conn = _live_connection()
        except Exception:
            _free.release()
            raise

    def cursor(self):
        return self._conn.cursor()

    def commit(self):
        self._conn.commit()

    def rollback(self):
        self._conn.rollback()
    
    def close(self):
        broken = bool(self._conn.closed)
        if not broken:
            try:
                self._conn.rollback()
            except Exception:
                broken = True
        _pool.putconn(self._conn, close=broken)
        _free.release()
