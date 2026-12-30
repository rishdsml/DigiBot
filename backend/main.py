from fastapi import FastAPI, Header
import os
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from fastapi.responses import JSONResponse
from auth import get_auth_url, get_flow, handle_callback
from dotenv import load_dotenv
import anthropic
import json
from fastapi import APIRouter
from pydantic import BaseModel
from agent.reporting_agent import run_reporting_agent
from fastapi.responses import RedirectResponse, StreamingResponse
from pydantic import BaseModel
from dependency import get_connected_account, get_account_summary, jwt_signup
import psycopg2
from datetime import date, timedelta, datetime
from zoneinfo import ZoneInfo
from fastapi import HTTPException
import jwt
from typing import List, Literal, Optional
from ETL.sync import sync
from pool import get_conn
import threading
from agent.reporting_agent import run_reporting_agent, conversation_history

sync_lock = threading.Lock()
load_dotenv()

app = FastAPI()
client = anthropic.Anthropic()

class ChatRequest(BaseModel):
    message: str

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("FRONTEND_ORIGIN", "http://localhost:3000").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

router = APIRouter()

class AgentRequest(BaseModel):
    message: str

histories: dict[str, list] = {}

@app.post("/agent/report")
def reporting_endpoint(request: AgentRequest, authorization: str = Header(None)):
    try:
        token = authorization.replace("Bearer ", "")
        jwt.decode(token, os.getenv("JWT_SECRET_KEY"), algorithms=["HS256"])
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or missing token")

    return run_reporting_agent(request.message, histories.setdefault(token, []))

@app.get("/")
def root():
    return {"status": "Vecto backend running"}


###MAIN AUTHENTICATION FLOW

#@app.get("/auth/login")
#def login():
    #auth_url = get_auth_url()
    r#eturn RedirectResponse(auth_url)

#@app.get("/auth/callback")
#def callback(code: str):
    #refresh_token = handle_callback(code)
    #return JSONResponse({
        #"message": "Google Ads authentication successful",
        #"refresh_token": refresh_token
    #})

#@app.get("/auth/callback")
#def callback(code: str):
    #refresh_token = handle_callback(code)
    #return RedirectResponse(
        #f"http://localhost:3000/connected?token={refresh_token}"
    #)

@app.post("/auth/signup")
def signup(email: Optional[str] = 'devendra@digitalmantra.in', platform: Optional[str] = "Google Ads", customer_id: Optional[str] = '7731902845'):

    account = get_connected_account()

    email = email or "devendra@digitalmantra.in"

    summary = get_account_summary(
        account["client_id"]
    )

    token = jwt_signup(
        email=email,
        client_id=account["client_id"],
        customer_id=account["customer_id"]
    )

    return {
        "display_email": email,
        "display_platform": platform,
        "display_id": account["customer_id"],
        "total_campaigns": summary["total_campaigns"],
        "total_ads": summary["total_ads"],
        "connected": True,
        "token": token
    }

@app.post("/sync")
def trigger_sync(authorization: str = Header(None)):
    try:
        token = authorization.replace("Bearer ", "")
        payload = jwt.decode(token, os.getenv("JWT_SECRET_KEY"), algorithms=["HS256"])
        client_id = payload["client_id"]
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or missing token")

    try:
        with sync_lock:       
            sync()
        return {"status": "Success"}
    except Exception as e:
        print(f"Sync failed: {e}")
        raise HTTPException(status_code=500, detail={"status": "Fail", "error": str(e)})

##DASHBOARD

def normalize_date_range(date_range: str):
    today = datetime.now(ZoneInfo("Asia/Kolkata")).date()

    if date_range == "LAST_7_DAYS":
        end_date = today
        start_date = today - timedelta(days=6)

    elif date_range == "LAST_30_DAYS":
        end_date = today
        start_date = today - timedelta(days=29)

    elif date_range == "THIS_MONTH":
        start_date = today.replace(day=1)
        end_date = today

    elif date_range == "LAST_MONTH":
        end_date = today.replace(day=1) - timedelta(days=1)
        start_date = end_date.replace(day=1)

    elif date_range == "THIS_QUARTER":
        quarter_start_month = ((today.month - 1) // 3) * 3 + 1
        start_date = date(today.year, quarter_start_month, 1)
        end_date = today

    elif date_range == "LAST_QUARTER":
        quarter_start_month = ((today.month - 1) // 3) * 3 + 1
        current_quarter_start = date(today.year, quarter_start_month, 1)
        end_date = current_quarter_start - timedelta(days=1)

        previous_quarter_start_month = ((end_date.month - 1) // 3) * 3 + 1
        start_date = date(end_date.year, previous_quarter_start_month, 1)

    else:
        raise HTTPException(status_code=400, detail="Invalid date range")

    return start_date, end_date

@app.get("/dashboard/primarykpis")
def get_primary_kpis(authorization: str = Header(None), date_range: str = "LAST_30_DAYS"):

    start_date, end_date = normalize_date_range(date_range)
    token = authorization.replace("Bearer ", "")
    payload = jwt.decode(token, os.getenv("JWT_SECRET_KEY"), algorithms=["HS256"])
    client_id = payload["client_id"]

    conn = get_conn()

    try:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT
                    COALESCE(SUM(cost), 0) AS spend,
                    COALESCE(SUM(conversions), 0) AS conversions,
                    COALESCE(SUM(clicks), 0) AS clicks,
                    COALESCE(SUM(impressions), 0) AS impressions
                FROM campaigns_daily
                WHERE client_id = %s
                  AND date >= %s
                  AND date <= %s;
            """, (client_id, start_date, end_date))

            row = cur.fetchone()

            return {
                "spend": float(row[0]),
                "conversions": float(row[1]),
                "clicks": int(row[2]),
                "impressions": int(row[3])
            }

    finally:
        conn.close()

@app.get("/dashboard/secondarykpis")
def get_secondary_kpis(authorization: str = Header(None), date_range: str = "LAST_30_DAYS"):

    start_date, end_date = normalize_date_range(date_range)
    token = authorization.replace("Bearer ", "")
    payload = jwt.decode(token, os.getenv("JWT_SECRET_KEY"), algorithms=["HS256"])
    client_id = payload["client_id"]

    conn = get_conn()

    try:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT
                    COALESCE(
                        ROUND(
                        SUM(clicks)::numeric / NULLIF(SUM(impressions), 0) * 100,
                        2
                      ),0
                    ) AS ctr,

                    COALESCE(
                        ROUND(
                        SUM(cost)::numeric / NULLIF(SUM(clicks), 0),
                        2
                     ), 0
                    ) AS cpc,

                    COALESCE(
                        ROUND(
                        SUM(cost)::numeric / NULLIF(SUM(conversions), 0),
                        2
                     ), 0
                    ) AS cpa

                FROM campaigns_daily
                WHERE client_id = %s
                  AND date >= %s
                  AND date <= %s;
            """, (client_id, start_date, end_date))

            row = cur.fetchone()

            return {
                "ctr": float(row[0]),
                "cpc": float(row[1]),
                "cpa": float(row[2])
            }

    finally:
        conn.close()

@app.get("/dashboard/spendanalysis")
def get_spend_analysis(authorization: str = Header(None), date_range: str = "LAST_30_DAYS"):

    start_date, end_date = normalize_date_range(date_range)
    token = authorization.replace("Bearer ", "")
    payload = jwt.decode(token, os.getenv("JWT_SECRET_KEY"), algorithms=["HS256"])
    client_id = payload["client_id"]

    conn = get_conn()

    try:
        with conn.cursor() as cur:

            cur.execute("""
                SELECT
                    date,
                    ROUND(SUM(cost)::numeric, 2) AS spend,
                    SUM(clicks) AS clicks,
                    SUM(conversions) AS conversions
                FROM campaigns_daily
                WHERE client_id = %s
                  AND date >= %s
                  AND date <= %s
                GROUP BY date
                ORDER BY date ASC;
            """, (client_id, start_date, end_date))

            daily_rows = cur.fetchall()

            cur.execute("""
                SELECT
                    campaign_id,
                    campaign_name,
                    ROUND(SUM(cost)::numeric, 2) AS spend,
                    SUM(conversions) AS conversions,
                    SUM(clicks) AS clicks,
                    SUM(impressions) AS impressions,
                    ROUND(
                        SUM(cost)::numeric / NULLIF(SUM(conversions), 0),
                        2
                    ) AS cpa,
                    ROUND(
                        SUM(cost)::numeric / NULLIF(SUM(clicks), 0),
                        2
                    ) AS cpc
                FROM campaigns_daily
                WHERE client_id = %s
                  AND date >= %s
                  AND date <= %s
                GROUP BY campaign_id, campaign_name
                ORDER BY spend DESC;
            """, (client_id, start_date, end_date))

            campaign_rows = cur.fetchall()

            cur.execute("""
                SELECT
                ad_id,
                ad_name,
                SUM(cost) AS spend,
                SUM(conversions) AS conversions,
                SUM(clicks) AS clicks,
                SUM(impressions) AS impressions,
                ROUND(
                   SUM(cost)::numeric / NULLIF(SUM(conversions), 0),
                   2
                ) AS cpa,
                ROUND(
                   SUM(cost)::numeric / NULLIF(SUM(clicks), 0),
                  2
                ) AS cpc
                FROM ads_daily
                WHERE client_id = %s
                AND date >= %s
                AND date <= %s
                GROUP BY ad_id, ad_name
                ORDER BY spend DESC;
            """, (client_id, start_date, end_date))

            ad_rows = cur.fetchall()

            insights = []
            if campaign_rows:
                top_campaign = max(campaign_rows, key=lambda row: row[3])
                top_name = top_campaign[1]
                top_spend = top_campaign[2]
                top_conversions = top_campaign[3]
                top_clicks = top_campaign[4]
                top_impressions = top_campaign[5]
                top_cpa = top_campaign[6]
                top_cpc = top_campaign[7]
                avg_cpa = sum(row[6] for row in campaign_rows if row[6] is not None) / len(
                   [row for row in campaign_rows if row[6] is not None]
                )
                avg_cpc = sum(row[7] for row in campaign_rows if row[7] is not None) / len(
                   [row for row in campaign_rows if row[7] is not None]
                )

                if top_cpa is not None and top_cpc is not None:
                    cpa_comparison = (
                      "below" if top_cpa < avg_cpa else "above"
                    )
                    cpc_comparison = (
                      "below" if top_cpc < avg_cpc else "above"
                    )
                    statement = (
                       f"**Winning Campaign:** {top_name} generated the highest conversion volume "
                       f"with {top_conversions:.0f} conversions. "
                       f"It spent ₹{top_spend:.2f}, with a CPA of ₹{top_cpa:.2f} "
                       f"and CPC of ₹{top_cpc:.2f}. "
                       f"Its CPA is {cpa_comparison} the campaign average "
                       f"of ₹{avg_cpa:.2f}, while its CPC is {cpc_comparison} "
                       f"the campaign average of ₹{avg_cpc:.2f}."
                       f" Given its leading conversion volume, this campaign may be a candidate "
                       f"for scaling. However, any budget increase should be evaluated against "
                       f"its CPA and overall cost efficiency to ensure additional spend can "
                       f"generate conversions without compromising returns."
                    )

                    insights.append(statement)

                worst_campaign = min(campaign_rows, key=lambda row: row[3])

                worst_name = worst_campaign[1]
                worst_spend = worst_campaign[2]
                worst_conversions = worst_campaign[3]
                worst_clicks = worst_campaign[4]
                worst_impressions = worst_campaign[5]
                worst_cpa = worst_campaign[6]
                worst_cpc = worst_campaign[7]
                worst_cpa_deviation = (
                    (worst_cpa - avg_cpa) / avg_cpa * 100
                    if worst_cpa is not None and avg_cpa > 0
                    else None
                )

                worst_cpc_deviation = (
                    (worst_cpc - avg_cpc) / avg_cpc * 100
                    if worst_cpc is not None and avg_cpc > 0
                    else None
                )

                if worst_cpa_deviation is not None and worst_cpc_deviation is not None:
                    cpa_direction = "higher" if worst_cpa_deviation > 0 else "lower"
                    cpc_direction = "higher" if worst_cpc_deviation > 0 else "lower"

                    statement = (
                        f"**Underperforming Campaign:** {worst_name} generated the lowest conversion volume, "
                        f"with {worst_conversions:.0f} conversions despite spending "
                        f"₹{worst_spend:.2f}. Its CPA is {abs(worst_cpa_deviation):.1f}% "
                        f"{cpa_direction} than the campaign average, while its CPC is "
                        f"{abs(worst_cpc_deviation):.1f}% {cpc_direction}."
                        f" This campaign warrants closer scrutiny before additional budget "
                        f"is allocated. Consider reviewing its targeting, bidding strategy, "
                        f"and conversion performance to identify opportunities to improve efficiency."
                    )

                    insights.append(statement)

            if ad_rows:
                top_ad = max(ad_rows, key=lambda row: row[3])
                top_ad_id = top_ad[0]
                top_ad_name = top_ad[1]
                top_ad_spend = top_ad[2]
                top_ad_conversions = top_ad[3]
                top_ad_clicks = top_ad[4]
                top_ad_impressions = top_ad[5]
                top_ad_cpa = top_ad[6]
                top_ad_cpc = top_ad[7]

                avg_ad_cpa = (
                   sum(row[6] for row in ad_rows if row[6] is not None) /
                   len([row for row in ad_rows if row[6] is not None])
                   if any(row[6] is not None for row in ad_rows)
                   else None
                )

                avg_ad_cpc = (
                   sum(row[7] for row in ad_rows if row[7] is not None) /
                   len([row for row in ad_rows if row[7] is not None])
                   if any(row[7] is not None for row in ad_rows)
                   else None
                )

                if top_ad_name and top_ad_conversions > 0:

                   statement = (
                    f"**Winning Ad:** {top_ad_name} is the leading conversion-generating ad, "
                    f"delivering {top_ad_conversions:.0f} conversions from "
                    f"{top_ad_clicks} clicks and {top_ad_impressions} impressions. "
                    f"It consumed ₹{top_ad_spend:.2f} in spend, with a CPA of "
                    f"₹{top_ad_cpa:.2f} and CPC of ₹{top_ad_cpc:.2f}. "
                    f"Its conversion volume makes it a strong creative candidate. "
                    f"Consider examining its messaging and creative attributes "
                    f"for patterns that could inform new ad variations and future testing."
                   )

                   insights.append(statement)

                worst_ad = min(ad_rows, key=lambda row: row[3])

                worst_ad_name = worst_ad[1]
                worst_ad_spend = worst_ad[2]
                worst_ad_conversions = worst_ad[3]
                worst_ad_clicks = worst_ad[4]
                worst_ad_impressions = worst_ad[5]
                worst_ad_cpa = worst_ad[6]
                worst_ad_cpc = worst_ad[7]

                worst_ad_cpa_deviation = (
                  (worst_ad_cpa - avg_ad_cpa) / avg_ad_cpa * 100
                  if worst_ad_cpa is not None and avg_ad_cpa is not None and avg_ad_cpa > 0
                  else None
                )

                if worst_ad_cpa_deviation is not None:
                    statement = (
                      f"**Underperforming Ad:** {worst_ad_name} is showing the weakest conversion contribution "
                      f"among the ads, generating only {worst_ad_conversions:.0f} conversions "
                      f"against ₹{worst_ad_spend:.2f} in spend. "
                      f"Its CPA is {abs(worst_ad_cpa_deviation):.1f}% "
                      f"{'higher' if worst_ad_cpa_deviation > 0 else 'lower'} "
                      f"than the average ad CPA of ₹{avg_ad_cpa:.2f}. "
                      f"This creative deserves a performance review. Examine its messaging, "
                      f"relevance and landing-page alignment to determine whether it should "
                      f"be refreshed, tested with new variations, or have its budget reduced."
                    )

                    insights.append(statement)

            if campaign_rows:
                bleeding_campaign = max(
                  (row for row in campaign_rows if row[3] > 0 and row[6] is not None),
                  key=lambda row: row[6],
                  default=None
                )
                if bleeding_campaign:
                    statement = (
                     f"**Money Bleeding:** {bleeding_campaign[1]} has the highest CPA at "
                     f"₹{bleeding_campaign[6]:.2f}, indicating that it is "
                     f"the least cost-efficient campaign in the account. "
                     f"Review its budget allocation and campaign performance "
                     f"to identify opportunities to reduce acquisition costs."
                    )
                    insights.append(statement)

            return {"insights": insights}
        

    finally:
        conn.close()

##Trend and Analysis

@app.get("/dashboard/campaigntrends")
def get_campaign_trends(authorization: str = Header(None), date_range: str = "LAST_7_DAYS"):
    start_date, end_date = normalize_date_range(date_range)
    token = authorization.replace("Bearer ", "")
    payload = jwt.decode(token, os.getenv("JWT_SECRET_KEY"), algorithms=["HS256"])
    client_id = payload["client_id"]

    conn = get_conn()

    try:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT
                    date,
                    campaign_id,
                    campaign_name,
                    SUM(cost) AS spend,
                    SUM(conversions) AS conversions,
                    SUM(clicks) AS clicks,
                    SUM(impressions) AS impressions
                FROM campaigns_daily
                WHERE client_id = %s
                  AND date >= %s
                  AND date <= %s
                GROUP BY date, campaign_id, campaign_name
                ORDER BY date ASC, campaign_name ASC;
            """, (client_id, start_date, end_date))

            rows = cur.fetchall()

        campaigns = {}
        aggregate = {}

        def initialize_metrics():
            return {
                "spend": 0,
                "conversions": 0,
                "clicks": 0,
                "impressions": 0
            }

        for row in rows:
            date = row[0].isoformat()
            campaign_name = row[2]

            metrics = {
                "spend": float(row[3] or 0),
                "conversions": float(row[4] or 0),
                "clicks": int(row[5] or 0),
                "impressions": int(row[6] or 0)
            }

            if campaign_name not in campaigns:
                campaigns[campaign_name] = {
                    "period_total": initialize_metrics(),
                    "daily": []
                }

            for metric, value in metrics.items():
                campaigns[campaign_name]["period_total"][metric] += value

            campaigns[campaign_name]["daily"].append({
                "date": date,
                **metrics
            })

            if date not in aggregate:
                aggregate[date] = initialize_metrics()

            for metric, value in metrics.items():
                aggregate[date][metric] += value

        def calculate_metrics(metrics):
            spend = metrics["spend"]
            conversions = metrics["conversions"]
            clicks = metrics["clicks"]

            return {
                "spend": round(spend, 2),
                "conversions": conversions,
                "clicks": clicks,
                "impressions": metrics["impressions"],
                "cpa": round(spend / conversions, 2) if conversions else 0,
                "cpc": round(spend / clicks, 2) if clicks else 0,
                "ctr": round(clicks / metrics["impressions"] * 100, 2)
                       if metrics["impressions"] else 0
            }

        trends = {}

        aggregate_total = initialize_metrics()

        for daily_metrics in aggregate.values():
            for metric, value in daily_metrics.items():
                aggregate_total[metric] += value

        trends["Aggregate"] = {
            "period_total": calculate_metrics(aggregate_total),
            "daily": [
                {
                    "date": date,
                    **calculate_metrics(metrics)
                }
                for date, metrics in sorted(aggregate.items())
            ]
        }

        for campaign_name, data in campaigns.items():
            period_total = calculate_metrics(data["period_total"])

            daily = [
                {
                    "date": item["date"],
                    **calculate_metrics(item)
                }
                for item in data["daily"]
            ]

            trends[campaign_name] = {
                "period_total": period_total,
                "daily": daily
            }

        return {"trends": trends}

    finally:
        conn.close()


@app.get("/dashboard/recommendations/spend-efficiency")
def get_spend_efficiency_recommendation(
    authorization: str = Header(None),
    date_range: str = "LAST_30_DAYS"
):
    start_date, end_date = normalize_date_range(date_range)
    token = authorization.replace("Bearer ", "")
    payload = jwt.decode(token, os.getenv("JWT_SECRET_KEY"), algorithms=["HS256"])
    client_id = payload["client_id"]

    conn = get_conn()

    try:
        with conn.cursor() as cur:
            cur.execute("""
                WITH account_metrics AS (
                    SELECT
                        COALESCE(SUM(cost), 0) AS total_spend,
                        COALESCE(SUM(conversions), 0) AS total_conversions
                    FROM campaigns_daily
                    WHERE client_id = %s
                      AND date >= %s
                      AND date <= %s
                ),

                campaign_metrics AS (
                    SELECT
                        campaign_id,
                        campaign_name,
                        SUM(cost) AS spend,
                        SUM(conversions) AS conversions,
                        SUM(clicks) AS clicks,
                        SUM(impressions) AS impressions
                    FROM campaigns_daily
                    WHERE client_id = %s
                      AND date >= %s
                      AND date <= %s
                    GROUP BY campaign_id, campaign_name
                )

                SELECT
                    c.campaign_id,
                    c.campaign_name,
                    c.spend,
                    c.conversions,
                    c.clicks,
                    c.impressions,

                    c.spend / NULLIF(c.conversions, 0) AS campaign_cpa,

                    a.total_spend,
                    a.total_conversions,

                    a.total_spend /
                        NULLIF(a.total_conversions, 0) AS account_cpa,

                    (
                        (
                            c.spend / NULLIF(c.conversions, 0)
                        ) /
                        NULLIF(
                            a.total_spend /
                            NULLIF(a.total_conversions, 0),
                            0
                        ) - 1
                    ) * 100 AS cpa_deviation,

                    c.spend /
                        NULLIF(a.total_spend, 0) * 100 AS spend_share,

                    c.conversions /
                        NULLIF(a.total_conversions, 0) * 100
                        AS conversion_share

                FROM campaign_metrics c
                CROSS JOIN account_metrics a

                WHERE c.conversions > 0
                  AND a.total_conversions > 0

                ORDER BY campaign_cpa DESC
                LIMIT 1;

            """, (
                client_id, start_date, end_date,
                client_id, start_date, end_date
            ))

            row = cur.fetchone()

        if not row:
            return {
                "recommendations": [],
                "message": "Insufficient conversion data to identify a campaign with elevated CPA."
            }

        (
            campaign_id,
            campaign_name,
            spend,
            conversions,
            clicks,
            impressions,
            campaign_cpa,
            total_spend,
            total_conversions,
            account_cpa,
            cpa_deviation,
            spend_share,
            conversion_share
        ) = row

        spend = float(spend or 0)
        conversions = float(conversions or 0)
        clicks = int(clicks or 0)
        impressions = int(impressions or 0)
        campaign_cpa = float(campaign_cpa or 0)
        total_spend = float(total_spend or 0)
        total_conversions = float(total_conversions or 0)
        account_cpa = float(account_cpa or 0)
        cpa_deviation = float(cpa_deviation or 0)
        spend_share = float(spend_share or 0)
        conversion_share = float(conversion_share or 0)

        summary = {
            "title": campaign_name,
            "finding": (
                f"{campaign_name} has the highest CPA in the account "
                f"at ₹{campaign_cpa:,.2f}, "
                f"{cpa_deviation:.1f}% above the account average."
            ),
            "evidence": {
                "spend": round(spend, 2),
                "conversions": conversions,
                "cpa": round(campaign_cpa, 2),
                "account_cpa": round(account_cpa, 2)
            },
            "action": (
                "Review campaign performance and keyword-level costs "
                "to identify opportunities to improve acquisition efficiency."
            )
        }

        detail = {
            "finding": (
                f"{campaign_name} has the highest campaign-level CPA "
                f"among campaigns with conversions during the selected period."
            ),

            "evidence": [
                {
                    "metric": "Campaign CPA",
                    "value": round(campaign_cpa, 2),
                    "comparison": round(account_cpa, 2),
                    "comparison_label": "Account average CPA",
                    "deviation_percentage": round(cpa_deviation, 2)
                },
                {
                    "metric": "Campaign Spend",
                    "value": round(spend, 2),
                    "comparison": round(total_spend, 2),
                    "comparison_label": "Account spend",
                    "share_percentage": round(spend_share, 2)
                },
                {
                    "metric": "Conversions",
                    "value": conversions,
                    "comparison": total_conversions,
                    "comparison_label": "Account conversions",
                    "share_percentage": round(conversion_share, 2)
                },
                {
                    "metric": "Clicks",
                    "value": clicks
                },
                {
                    "metric": "Impressions",
                    "value": impressions
                },
                {
                    "metric": "CTR",
                    "value": round(clicks / impressions * 100, 2)
                    if impressions else None
                },
                {
                    "metric": "CPC",
                    "value": round(spend / clicks, 2)
                    if clicks else None
                }
            ],

            "investigation": [
                "Review keyword-level spend and conversion performance.",
                "Identify search terms consuming spend without generating conversions.",
                "Examine ad group performance to locate areas contributing to elevated CPA.",
                "Review bidding strategy and targeting settings."
            ],

            "recommended_actions": [
                "Investigate high-cost keywords and search terms.",
                "Evaluate whether budget allocation can be improved.",
                "Review bidding and targeting settings before making adjustments."
            ]
        }

        return {
            "recommendations": [
                {
                    "category": "SPEND_EFFICIENCY",
                    "summary": summary,
                    "detail": detail
                }
            ]
        }

    finally:
        conn.close()


@app.get("/dashboard/recommendations/scale-best-ad")
def get_scale_best_ad_recommendation(
    authorization: str = Header(None),
    date_range: str = "LAST_30_DAYS"
):
    start_date, end_date = normalize_date_range(date_range)
    token = authorization.replace("Bearer ", "")
    payload = jwt.decode(token, os.getenv("JWT_SECRET_KEY"), algorithms=["HS256"])
    client_id = payload["client_id"]

    conn = get_conn()

    try:
        with conn.cursor() as cur:
            cur.execute("""
                WITH account_metrics AS (
                    SELECT
                        COALESCE(SUM(cost), 0) AS total_spend,
                        COALESCE(SUM(conversions), 0) AS total_conversions,
                        COALESCE(SUM(conversion_value), 0) AS total_conversion_value
                    FROM campaigns_daily
                    WHERE client_id = %s
                      AND date >= %s
                      AND date <= %s
                ),

                campaign_names AS (
                    SELECT
                        campaign_id,
                        MAX(campaign_name) AS campaign_name
                    FROM campaigns_daily
                    WHERE client_id = %s
                      AND date >= %s
                      AND date <= %s
                    GROUP BY campaign_id
                ),

                ad_metrics AS (
                    SELECT
                        ad_id,
                        ad_name,
                        campaign_id,
                        ad_type,
                        ad_strength,
                        SUM(cost) AS spend,
                        SUM(conversions) AS conversions,
                        SUM(clicks) AS clicks,
                        SUM(impressions) AS impressions,
                        SUM(conversion_value) AS conversion_value
                    FROM ads_daily
                    WHERE client_id = %s
                      AND date >= %s
                      AND date <= %s
                    GROUP BY
                        ad_id,
                        ad_name,
                        campaign_id,
                        ad_type,
                        ad_strength
                )

                SELECT
                    ad.ad_id,
                    ad.ad_name,
                    ad.campaign_id,
                    cn.campaign_name,
                    ad.ad_type,
                    ad.ad_strength,
                    ad.spend,
                    ad.conversions,
                    ad.clicks,
                    ad.impressions,
                    ad.conversion_value,

                    ad.spend /
                        NULLIF(ad.conversions, 0) AS ad_cpa,

                    ad.conversion_value /
                        NULLIF(ad.spend, 0) AS ad_roas,

                    a.total_spend,
                    a.total_conversions,
                    a.total_conversion_value,

                    a.total_spend /
                        NULLIF(a.total_conversions, 0) AS account_cpa,

                    a.total_conversion_value /
                        NULLIF(a.total_spend, 0) AS account_roas,

                    ad.spend /
                        NULLIF(a.total_spend, 0) * 100 AS spend_share,

                    ad.conversions /
                        NULLIF(a.total_conversions, 0) * 100
                        AS conversion_share

                FROM ad_metrics ad
                LEFT JOIN campaign_names cn
                    ON ad.campaign_id = cn.campaign_id
                CROSS JOIN account_metrics a

                WHERE ad.conversions > 0
                  AND a.total_conversions > 0

                ORDER BY ad.conversions DESC, ad.spend DESC
                LIMIT 1;

            """, (
                client_id, start_date, end_date,
                client_id, start_date, end_date,
                client_id, start_date, end_date
            ))

            row = cur.fetchone()

        if not row:
            return {
                "recommendations": [],
                "message": "Insufficient conversion data to identify an ad for scaling."
            }

        (
            ad_id,
            ad_name,
            campaign_id,
            campaign_name,
            ad_type,
            ad_strength,
            spend,
            conversions,
            clicks,
            impressions,
            conversion_value,
            ad_cpa,
            ad_roas,
            total_spend,
            total_conversions,
            total_conversion_value,
            account_cpa,
            account_roas,
            spend_share,
            conversion_share
        ) = row

        spend = float(spend or 0)
        conversions = float(conversions or 0)
        clicks = int(clicks or 0)
        impressions = int(impressions or 0)
        conversion_value = float(conversion_value or 0)

        total_spend = float(total_spend or 0)
        total_conversions = float(total_conversions or 0)
        total_conversion_value = float(total_conversion_value or 0)

        ad_cpa = float(ad_cpa) if ad_cpa is not None else None
        ad_roas = float(ad_roas) if ad_roas is not None else None
        account_cpa = float(account_cpa) if account_cpa is not None else None
        account_roas = float(account_roas) if account_roas is not None else None

        spend_share = float(spend_share or 0)
        conversion_share = float(conversion_share or 0)

        summary = {
            "title": ad_name,
            "finding": (
                f"{ad_name} generated the highest conversion volume "
                f"among ads, with {conversions:g} conversions "
                f"during the selected period."
            ),
            "evidence": {
                "campaign": campaign_name,
                "ad_type": ad_type,
                "ad_strength": ad_strength,
                "spend": round(spend, 2),
                "conversions": conversions,
                "cpa": round(ad_cpa, 2) if ad_cpa is not None else None,
                "roas": round(ad_roas, 2) if ad_roas is not None else None
            },
            "action": (
                "Review the ad's performance and its campaign's "
                "budget headroom before considering further investment."
            )
        }

        detail = {
            "finding": (
                f"{ad_name} generated the highest conversion volume "
                f"among ads during the selected period."
            ),

            "evidence": [
                {
                    "metric": "Conversions",
                    "value": conversions,
                    "comparison": total_conversions,
                    "comparison_label": "Account conversions",
                    "share_percentage": round(conversion_share, 2)
                },
                {
                    "metric": "Ad Spend",
                    "value": round(spend, 2),
                    "comparison": round(total_spend, 2),
                    "comparison_label": "Account spend",
                    "share_percentage": round(spend_share, 2)
                },
                {
                    "metric": "Ad CPA",
                    "value": round(ad_cpa, 2)
                    if ad_cpa is not None else None,
                    "comparison": round(account_cpa, 2)
                    if account_cpa is not None else None,
                    "comparison_label": "Account average CPA"
                },
                {
                    "metric": "Ad ROAS",
                    "value": round(ad_roas, 2)
                    if ad_roas is not None else None,
                    "comparison": round(account_roas, 2)
                    if account_roas is not None else None,
                    "comparison_label": "Account ROAS"
                },
                {
                    "metric": "Conversion Value",
                    "value": round(conversion_value, 2)
                },
                {
                    "metric": "CTR",
                    "value": round(clicks / impressions * 100, 2)
                    if impressions else None
                },
                {
                    "metric": "CPC",
                    "value": round(spend / clicks, 2)
                    if clicks else None
                },
                {
                    "metric": "Ad Strength",
                    "value": ad_strength
                }
            ],

            "investigation": [
                "Review the ad's daily conversion and spend trends.",
                "Examine its headlines, descriptions and creative assets.",
                "Compare its performance with other ads in the same campaign.",
                "Review the campaign's budget utilisation and CPA stability."
            ],

            "recommended_actions": [
                "Evaluate whether the campaign has sufficient budget headroom.",
                "Identify the creative elements contributing to the ad's performance.",
                "Consider testing variations while retaining the existing ad.",
                "Monitor campaign-level CPA and ROAS before increasing spend."
            ]
        }

        return {
            "recommendations": [
                {
                    "category": "SCALE_BEST_AD",
                    "summary": summary,
                    "detail": detail
                }
            ]
        }

    finally:
        conn.close()


@app.get("/dashboard/recommendations/zero-conversion-spend")
def get_zero_conversion_spend_recommendation(
    authorization: str = Header(None),
    date_range: str = "LAST_30_DAYS"
):
    start_date, end_date = normalize_date_range(date_range)
    token = authorization.replace("Bearer ", "")
    payload = jwt.decode(token, os.getenv("JWT_SECRET_KEY"), algorithms=["HS256"])
    client_id = payload["client_id"]

    conn = get_conn()

    try:
        with conn.cursor() as cur:
            cur.execute("""
                WITH keyword_metrics AS (
                    SELECT
                        criterion_id,
                        keyword_text,
                        campaign_id,
                        ad_group_id,
                        match_type,
                        is_negative,

                        SUM(cost) AS spend,
                        SUM(conversions) AS conversions,
                        SUM(clicks) AS clicks,
                        SUM(impressions) AS impressions

                    FROM keywords_daily

                    WHERE client_id = %s
                      AND date >= %s
                      AND date <= %s

                    GROUP BY
                        criterion_id,
                        keyword_text,
                        campaign_id,
                        ad_group_id,
                        match_type,
                        is_negative
                ),

                flagged_keywords AS (
                    SELECT *
                    FROM keyword_metrics
                    WHERE conversions = 0
                      AND is_negative = FALSE
                ),

                account_metrics AS (
                    SELECT
                        COALESCE(SUM(cost), 0) AS total_spend,
                        COALESCE(SUM(conversions), 0) AS total_conversions
                    FROM keywords_daily
                    WHERE client_id = %s
                      AND date >= %s
                      AND date <= %s
                      AND is_negative = FALSE
                )

                SELECT
                    f.criterion_id,
                    f.keyword_text,
                    f.campaign_id,
                    f.ad_group_id,
                    f.match_type,
                    f.spend,
                    f.clicks,
                    f.impressions,
                    f.conversions,

                    f.spend / NULLIF(f.clicks, 0) AS cpc,

                    f.clicks::numeric /
                        NULLIF(f.impressions, 0) * 100 AS ctr,

                    a.total_spend,
                    a.total_conversions

                FROM flagged_keywords f
                CROSS JOIN account_metrics a

                ORDER BY f.spend DESC;

            """, (
                client_id, start_date, end_date,
                client_id, start_date, end_date
            ))

            rows = cur.fetchall()

        if not rows:
            return {
                "recommendations": [],
                "message": (
                    "No keywords met the zero-conversion "
                    "alert criteria during this period."
                )
            }

        flagged_keywords = []

        total_flagged_spend = 0
        total_flagged_clicks = 0
        total_flagged_impressions = 0

        for row in rows:
            (
                criterion_id,
                keyword_text,
                campaign_id,
                ad_group_id,
                match_type,
                spend,
                clicks,
                impressions,
                conversions,
                cpc,
                ctr,
                total_spend,
                total_conversions
            ) = row

            spend = float(spend or 0)
            clicks = int(clicks or 0)
            impressions = int(impressions or 0)

            cpc = float(cpc) if cpc is not None else None
            ctr = float(ctr) if ctr is not None else None

            total_flagged_spend += spend
            total_flagged_clicks += clicks
            total_flagged_impressions += impressions

            flagged_keywords.append({
                "criterion_id": criterion_id,
                "keyword": keyword_text,
                "campaign_id": campaign_id,
                "ad_group_id": ad_group_id,
                "match_type": match_type,
                "spend": round(spend, 2),
                "clicks": clicks,
                "impressions": impressions,
                "conversions": 0,
                "cpc": round(cpc, 2) if cpc is not None else None,
                "ctr": round(ctr, 2) if ctr is not None else None
            })

        total_flagged_spend = round(total_flagged_spend, 2)

        total_spend = float(rows[0][11] or 0)
        total_conversions = float(rows[0][12] or 0)

        spend_share = (
            round(total_flagged_spend / total_spend * 100, 2)
            if total_spend > 0 else None
        )

        summary = {
            "title": "Zero-Conversion Spend Alert",
            "finding": (
                f"₹{total_flagged_spend:,.2f} spent across "
                f"{len(flagged_keywords)} keywords, generating "
                f"{total_flagged_clicks:,} clicks but zero "
                f"recorded conversions."
            ),
            "evidence": {
                "flagged_keywords": len(flagged_keywords),
                "total_spend": total_flagged_spend,
                "total_clicks": total_flagged_clicks,
                "total_impressions": total_flagged_impressions,
                "recorded_conversions": 0,
                "account_spend": round(total_spend, 2),
                "account_conversions": total_conversions,
                "spend_share_percentage": spend_share
            },
            "action": (
                "Investigate search-term relevance, keyword intent, "
                "landing-page experience and conversion tracking. "
                "Review these keywords before continuing to allocate spend."
            )
        }

        detail = {
            "finding": (
                f"{len(flagged_keywords)} keywords each generated "
                f"at least 30 clicks but recorded zero conversions "
                f"during the selected period."
            ),

            "evidence": flagged_keywords,

            "investigation": [
                "Review the actual search terms triggering these keywords.",
                "Check whether search intent matches the advertised service.",
                "Inspect landing-page relevance and user experience.",
                "Validate conversion tracking to ensure conversions are being recorded.",
                "Review keyword match types and targeting settings."
            ],

            "recommended_actions": [
                "Prioritise investigation of keywords with the highest spend.",
                "Add irrelevant search terms as negative keywords where appropriate.",
                "Refine match types and targeting where search intent is too broad.",
                "Review landing pages and conversion tracking.",
                "Consider reducing or pausing spend only after validating the findings."
            ]
        }

        return {
            "recommendations": [
                {
                    "category": "ZERO_CONVERSION_SPEND",
                    "summary": summary,
                    "detail": detail
                }
            ]
        }

    finally:
        conn.close()



