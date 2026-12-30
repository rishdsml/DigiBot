import jwt
from datetime import datetime, timedelta, timezone
import os
import psycopg2
from fastapi import HTTPException
from pool import get_conn


def get_connected_account():

    conn = get_conn()

    try:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT id, email, customer_id
                FROM connected_accounts
                WHERE email = %s
                LIMIT 1
            """, ("devendra@digitalmantra.in",))

            row = cur.fetchone()

            if not row:
                raise HTTPException(
                    status_code=404,
                    detail="Connected account not found"
                )

            return {
                "client_id": row[0],
                "email": row[1],
                "customer_id": row[2]
            }

    finally:
        conn.close()

def get_account_summary(client_id: str):

    conn = get_conn()

    try:
        with conn.cursor() as cur:

            cur.execute("""
                SELECT COUNT(DISTINCT campaign_id)
                FROM campaigns_daily
                WHERE client_id = %s
            """, (client_id,))

            total_campaigns = cur.fetchone()[0]

            cur.execute("""
                SELECT COUNT(DISTINCT ad_id)
                FROM ads_daily
                WHERE client_id = %s
            """, (client_id,))

            total_ads = cur.fetchone()[0]

            return {
                "total_campaigns": total_campaigns,
                "total_ads": total_ads,
            }

    finally:
        conn.close()

def jwt_signup(email: str, client_id: str, customer_id: str):

    payload = {
        "sub": "devendra@digitalmantra.in",
        "client_id": str(client_id),
        "customer_id": str(customer_id),
        "iat": datetime.now(timezone.utc),
        "exp": datetime.now(timezone.utc) + timedelta(days=1)
    }

    token = jwt.encode(
        payload,
        os.getenv("JWT_SECRET_KEY"),
        algorithm="HS256"
    )

    return token
