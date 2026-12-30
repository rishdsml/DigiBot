import threading
from dotenv import load_dotenv
from psycopg2.pool import ThreadedConnectionPool
import os

load_dotenv()

SIZE = 5
_pool = ThreadedConnectionPool(SIZE, SIZE, os.getenv("DATABASE_URL"))
_free = threading.BoundedSemaphore(SIZE)

class get_conn():
    def __init__(self):
        _free.acquire()
        try:
            self._conn = _pool.getconn()
        except Exception:
            _free.release()
            raise

    def cursor(self):
        return self._conn.cursor()
    
    def close(self):
        broken = bool(self._conn.closed)
        if not broken:
            try:
                self._conn.rollback()
            except Exception:
                broken = True
        _pool.putconn(self._conn, close=broken)
        _free.release()
