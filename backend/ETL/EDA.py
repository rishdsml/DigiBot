import os
import requests
from dotenv import load_dotenv
from google.oauth2.credentials import Credentials
import google.auth.transport.requests

load_dotenv()

import os
REFRESH_TOKEN = os.getenv("REFRESH_TOKEN")

load_dotenv()

CUSTOMER_ID = "5348193043"

def get_access_token(REFRESH_TOKEN: str):
    credentials = Credentials(
        token=None,
        refresh_token=REFRESH_TOKEN,
        token_uri="https://oauth2.googleapis.com/token",
        client_id=os.getenv("GOOGLE_CLIENT_ID"),
        client_secret=os.getenv("GOOGLE_CLIENT_SECRET"),
    )
    request = google.auth.transport.requests.Request()
    credentials.refresh(request)
    return credentials.token


def run_gaql(query: str, CUSTOMER_ID: str, REFRESH_TOKEN: str):
    access_token = get_access_token(REFRESH_TOKEN)

    url = f"https://googleads.googleapis.com/v26/customers/{CUSTOMER_ID}/googleAds:search"

    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json",
    }

    body = {"query": query}

    response = requests.post(
        url,
        headers=headers,
        json=body,
        timeout=60
    )

    print("HTTP STATUS:", response.status_code)

    data = response.json()

    if response.status_code != 200:
        print("GOOGLE ADS API ERROR:")
        print(data)
        response.raise_for_status()

    print("TOTAL RESULTS:", data.get("totalResultsCount"))
    print("NEXT PAGE TOKEN:", bool(data.get("nextPageToken")))

    return data


def get_keyword_daily_metrics(
    start_date: str,
    end_date: str,
    CUSTOMER_ID: str,
    REFRESH_TOKEN: str
):
    """Fetch keyword attributes and daily performance metrics."""

    query = f"""
        SELECT
            segments.date,

            -- Campaign identity
            campaign.id,
            campaign.name,

            -- Ad Group identity
            ad_group.id,
            ad_group.name,

            -- Keyword identity
            ad_group_criterion.criterion_id,
            ad_group_criterion.keyword.text,
            ad_group_criterion.keyword.match_type,

            -- Status
            ad_group_criterion.status,
            ad_group_criterion.negative,

            -- Bidding
            ad_group_criterion.cpc_bid_micros,

            -- Quality
            ad_group_criterion.quality_info.quality_score,
            ad_group_criterion.quality_info.creative_quality_score,
            ad_group_criterion.quality_info.post_click_quality_score,
            ad_group_criterion.quality_info.search_predicted_ctr,

            -- Raw performance
            metrics.impressions,
            metrics.clicks,
            metrics.cost_micros,
            metrics.conversions,
            metrics.conversions_value

        FROM keyword_view

        WHERE segments.date BETWEEN '{start_date}' AND '{end_date}'
    """

    result = run_gaql(query, CUSTOMER_ID, REFRESH_TOKEN)

    return result.get("results", [])


def eda_keywords():
    """EDA: Inspect keyword fields before schema mapping."""

    print("Fetching Keyword daily performance and metadata...")

    rows = get_keyword_daily_metrics(
        "2026-01-01",
        "2026-10-30",
        CUSTOMER_ID,
        REFRESH_TOKEN
    )

    if not rows:
        print("No Keyword records found.")
        return

    print(f"\n--- TOTAL RECORDS: {len(rows)} ---")

    print("\n--- RAW API RESPONSE ---")
    print(rows[:2])

    parsed_rows = []

    def micros_to_currency(value):
        return float(value) / 1_000_000 if value is not None else None

    for row in rows[:8]:

        seg = row.get("segments", {})
        camp = row.get("campaign", {})
        ag = row.get("adGroup", {})
        criterion = row.get("adGroupCriterion", {})
        keyword = criterion.get("keyword", {})
        quality = criterion.get("qualityInfo", {})
        met = row.get("metrics", {})

        cost = micros_to_currency(met.get("costMicros"))

        parsed = {

            # Identity
            "date": seg.get("date"),

            # Hierarchy
            "campaign_id": camp.get("id"),
            "campaign_name": camp.get("name"),

            "ad_group_id": ag.get("id"),
            "ad_group_name": ag.get("name"),

            # Keyword identity
            "criterion_id": criterion.get("criterionId"),
            "keyword_text": keyword.get("text"),
            "match_type": keyword.get("matchType"),

            # Status
            "status": criterion.get("status"),
            "is_negative": criterion.get("negative"),

            # Bidding
            "cpc_bid": micros_to_currency(
                criterion.get("cpcBidMicros")
            ),

            # Quality
            "quality_score": quality.get("qualityScore"),
            "ad_relevance": quality.get("creativeQualityScore"),
            "landing_page_experience": quality.get("postClickQualityScore"),
            "expected_ctr": quality.get("searchPredictedCtr"),

            # Performance
            "impressions": met.get("impressions"),
            "clicks": met.get("clicks"),
            "cost": cost,
            "conversions": met.get("conversions"),
            "conversion_value": met.get("conversionsValue"),

            # Derived metrics
            "ctr": (
                float(met["clicks"]) / float(met["impressions"])
                if met.get("impressions") not in (None, "0", 0)
                else None
            ),

            "cpc": (
                cost / float(met["clicks"])
                if met.get("clicks") not in (None, "0", 0)
                else None
            ),

            "cvr": (
                float(met["conversions"]) / float(met["clicks"])
                if met.get("clicks") not in (None, "0", 0)
                else None
            ),

            "cpa": (
                cost / float(met["conversions"])
                if met.get("conversions") not in (None, "0", 0)
                else None
            ),

            "roas": (
                float(met["conversionsValue"]) / cost
                if cost not in (None, 0)
                else None
            )
        }

        parsed_rows.append(parsed)

        print("\n--- PARSED KEYWORD ---")

        for key, value in parsed.items():
            print(f"{key}: {value}")

    # Field completeness
    print("\n--- FIELD COMPLETENESS ---")

    sections = {
        "campaign": "campaign",
        "ad_group": "adGroup",
        "criterion": "adGroupCriterion",
        "metrics": "metrics"
    }

    for section_name, section_key in sections.items():

        print(f"\n{section_name.upper()}")

        all_keys = set()

        for row in rows:
            all_keys.update(row.get(section_key, {}).keys())

        for row_key in sorted(all_keys):

            present = sum(
                1 for row in rows
                if row.get(section_key, {}).get(row_key) is not None
            )

            print(
                f"{row_key}: {present}/{len(rows)} "
                f"({present / len(rows) * 100:.1f}%)"
            )


if __name__ == "__main__":
    eda_keywords()