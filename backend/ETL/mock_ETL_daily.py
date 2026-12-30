import os
import requests
import json
from dotenv import load_dotenv
import psycopg2
import os
from psycopg2.extras import Json

load_dotenv()

CUSTOMER_ID = "7731902845"
CLIENT_ID = "a3f1c82d-5b4e-4d9a-b7e1-9c2f0d3a6e81"
MOCK_DIR = os.path.join(os.path.dirname(__file__), "mock")

def load_json(filename: str) -> list[dict]:
    path = os.path.join(MOCK_DIR, filename)
    with open(path, "r") as f:
        data = json.load(f)
    return data.get("results", [])


##EXTRACT LAYER

def get_conversion_action_metadata():
    raw = load_json("mock_conversion_metadata.json")
    meta_map = {}
    for row in raw:
        ca = row["conversionAction"]
        meta_map[ca["resourceName"]] = {
            "id": ca.get("id"),
            "name": ca.get("name"),
            "category": ca.get("category"),
            "type": ca.get("type"),
            "origin": ca.get("origin"),
            "primaryForGoal": ca.get("primaryForGoal"),
            "status": ca.get("status"),
        }
    return meta_map


def get_daily_metrics(mode: str) -> list[dict]:
    """mode: 'backfill' or 'daily'"""
    filename = f"mock_conversion_{mode}.json"
    return load_json(filename)


def get_campaign_daily_metrics(mode: str) -> list[dict]:
    filename = f"mock_campaigns_{mode}.json"
    return load_json(filename)


def get_ad_group_daily_metrics(mode: str) -> list[dict]:
    filename = f"mock_ad_group_{mode}.json"
    return load_json(filename)


def get_keyword_daily_metrics(mode: str) -> list[dict]:
    filename = f"mock_keyword_{mode}.json"
    return load_json(filename)


def get_search_terms_daily_metrics(mode: str) -> list[dict]:
    filename = f"mock_search_{mode}.json"
    return load_json(filename)


def get_ads_daily_metrics(mode: str) -> list[dict]:
    filename = f"mock_ads_{mode}.json"
    return load_json(filename)


###TRANSFORMATION LAYER

###TRANSFORMATION LAYER

def transform_conversion_action(meta_data: dict, metrics_data: list[dict]):
    if not metrics_data:
       print("No metric records found.")
       return
    
    data = []
    for row in metrics_data: 
        segments = row.get("segments", {})
        metrics = row.get("metrics", {})
        res_name = segments.get("conversionAction", "")

        meta = meta_data.get(res_name, {})

        cleaned_metrics = {
          "conversions": float(metrics.get("conversions", 0.0)),
          "conversionsValue": float(metrics.get("conversionsValue", 0.0)),
          "allConversions": float(metrics.get("allConversions", 0.0)),
          "allConversionsValue": float(metrics.get("allConversionsValue", 0.0)),
        }

        combined_row = {
          "client_id": "d1e2971e-e7c9-4bfe-8594-e73cf2ddb927",
          "conversion_action_id": meta.get("id"),
          "conversion_action_name": meta.get("name"),
          "conversion_category": meta.get("category"),
          "conversion_type": meta.get("type"),
          "conversion_origin": meta.get("origin"),
          "action_optimization": "PRIMARY" if meta.get("primaryForGoal") else "SECONDARY",
          "status": meta.get("status"),
          "conversions": cleaned_metrics.get("conversions"),
          "conversion_value": cleaned_metrics.get("conversionsValue"),
          "all_conversions": cleaned_metrics.get("allConversions"),
          "all_conversions_value": cleaned_metrics.get("allConversionsValue"),
          "date": segments.get("date"),
        }

        data.append(combined_row)

    return data


def transform_campaign_daily_metrics(metrics_data: list[dict]) -> list[dict]:

    if not metrics_data:
        print("No Campaign metric records found")
        return []

    data = []

    for row in metrics_data:
        campaign = row.get("campaign", {})
        metrics = row.get("metrics", {})
        segments = row.get("segments", {})
        campaigns_budget = row.get("campaignBudget", {})

        impressions = int(metrics.get("impressions", 0))
        clicks = int(metrics.get("clicks", 0))
        cost_micros = float(metrics.get("costMicros", 0.0))
        cost = cost_micros / 1_000_000.0

        conversions = float(metrics.get("conversions", 0.0))
        conversions_value = float(metrics.get("conversionsValue", 0.0))

        ctr = clicks / impressions if impressions > 0 else None
        cpc = cost / clicks if clicks > 0 else None
        cpa = cost / conversions if conversions > 0 else None
        roas = conversions_value / cost if cost > 0 else None
        cvr = conversions / clicks if clicks > 0 else None

        # Bidding targets
        target_cpa_micros = (
            (campaign.get("targetCpa") or {}).get("targetCpaMicros")
            or (campaign.get("maximizeConversions") or {}).get("targetCpaMicros")
        )

        target_roas = (
            (campaign.get("targetRoas") or {}).get("targetRoas")
            or (campaign.get("maximizeConversionValue") or {}).get("targetRoas")
        )

        row = {
            "client_id": "d1e2971e-e7c9-4bfe-8594-e73cf2ddb927",
            "date": segments.get("date"),

            "campaign_id": campaign.get("id"),
            "campaign_name": campaign.get("name"),
            "channel_type": campaign.get("advertisingChannelType"),
            "channel_subtype": campaign.get("advertisingChannelSubType"),

            # Campaign Configuration
            "status": campaign.get("status"),
            "primary_status": campaign.get("primaryStatus"),
            "primary_status_reasons": campaign.get("primaryStatusReasons"),

            # Search Metrics
            "search_impression_share": metrics.get("searchImpressionShare"),
            "search_budget_lost_is": metrics.get("searchBudgetLostImpressionShare"),
            "search_rank_lost_is": metrics.get("searchRankLostImpressionShare"),
            "search_top_is": metrics.get("topImpressionPercentage"),
            "search_abs_top_is": metrics.get("absoluteTopImpressionPercentage"),

            # Performance Metrics
            "impressions": impressions,
            "clicks": clicks,
            "cost": cost,
            "conversions": conversions,
            "conversion_value": conversions_value,
            "ctr": ctr,
            "cpc": cpc,
            "cvr": cvr,
            "cpa": cpa,
            "roas": roas,

            # Budget Configuration
            "budget_id": campaigns_budget.get("id"),
            "budget_amount": (
                float(campaigns_budget.get("amountMicros")) / 1_000_000.0
                if campaigns_budget.get("amountMicros") is not None else None
            ),
            "budget_period": campaigns_budget.get("period"),
            "is_budget_shared": campaigns_budget.get("explicitlyShared"),
            "budget_reference_count": campaigns_budget.get("referenceCount"),
            "budget_delivery_method": campaigns_budget.get("deliveryMethod"),

            # Bidding Configuration
            "bidding_strategy_type": campaign.get("biddingStrategyType"),
            "target_cpa": (
                float(target_cpa_micros) / 1_000_000.0
                if target_cpa_micros is not None else None
            ),
            "target_roas": target_roas,
        }

        data.append(row)

    return data



def transform_ad_group_daily_metrics(metrics_data: list[dict]) -> list[dict]:

    if not metrics_data:
        print("No Ad Group metric records found")
        return []

    data = []

    for row in metrics_data:
        campaign = row.get("campaign", {})
        ad_group = row.get("adGroup", {})
        metrics = row.get("metrics", {})
        segments = row.get("segments", {})

        impressions = int(metrics.get("impressions", 0))
        clicks = int(metrics.get("clicks", 0))
        cost_micros = float(metrics.get("costMicros", 0.0))
        cost = cost_micros / 1_000_000.0

        conversions = float(metrics.get("conversions", 0.0))
        conversions_value = float(metrics.get("conversionsValue", 0.0))
        all_conversions = float(metrics.get("allConversions", 0.0))
        all_conversions_value = float(metrics.get("allConversionsValue", 0.0))

        ctr = clicks / impressions if impressions > 0 else None
        cpc = cost / clicks if clicks > 0 else None
        cpa = cost / conversions if conversions > 0 else None
        roas = conversions_value / cost if cost > 0 else None
        cvr = conversions / clicks if clicks > 0 else None

        row = {
            "client_id": "d1e2971e-e7c9-4bfe-8594-e73cf2ddb927",
            "date": segments.get("date"),

            "campaign_id": campaign.get("id"),
            "campaign_name": campaign.get("name"),
            "ad_group_id": ad_group.get("id"),
            "ad_group_name": ad_group.get("name"),
            "type": ad_group.get("type"),

            # Configuration
            "status": ad_group.get("status"),
            "primary_status": ad_group.get("primaryStatus"),
            "primary_status_reasons": ad_group.get("primaryStatusReasons"),

            "cpc_bid": (
                float(ad_group.get("cpcBidMicros")) / 1_000_000.0
                if ad_group.get("cpcBidMicros") is not None else None
            ),
            "target_cpa": (
                float(ad_group.get("targetCpaMicros")) / 1_000_000.0
                if ad_group.get("targetCpaMicros") is not None else None
            ),
            "target_roas": ad_group.get("targetRoas"),

            "effective_target_cpa": (
                float(ad_group.get("effectiveTargetCpaMicros")) / 1_000_000.0
                if ad_group.get("effectiveTargetCpaMicros") is not None else None
            ),
            "effective_target_cpa_source": ad_group.get("effectiveTargetCpaSource"),
            "effective_target_roas": ad_group.get("effectiveTargetRoas"),
            "effective_target_roas_source": ad_group.get("effectiveTargetRoasSource"),
            "optimized_targeting_enabled": ad_group.get("optimizedTargetingEnabled"),

            # Performance
            "impressions": impressions,
            "clicks": clicks,
            "cost": cost,
            "conversions": conversions,
            "conversion_value": conversions_value,
            "all_conversions": all_conversions,
            "all_conversion_value": all_conversions_value,

            # Search Metrics
            "search_impression_share": metrics.get("searchImpressionShare"),
            "search_rank_lost_is": metrics.get("searchRankLostImpressionShare"),
            "top_impression_percentage": metrics.get("topImpressionPercentage"),
            "absolute_top_impression_percentage": metrics.get("absoluteTopImpressionPercentage"),

            # Derived Metrics
            "ctr": ctr,
            "cpc": cpc,
            "cvr": cvr,
            "cpa": cpa,
            "roas": roas,
        }

        data.append(row)

    return data



def transform_keyword(keywords_data: list[dict]) -> list[dict]:
    if not keywords_data:
        print("No keywords data found to be transformed")
        return []

    data = []

    for row in keywords_data:
        segments = row.get("segments", {})
        campaign = row.get("campaign", {})
        ad_group = row.get("adGroup", {})
        criterion = row.get("adGroupCriterion", {})
        keyword = criterion.get("keyword", {})
        quality = criterion.get("qualityInfo", {})
        metrics = row.get("metrics", {})

        cpc_bid = criterion.get("cpcBidMicros")
        if cpc_bid is not None:
            cpc_bid = float(cpc_bid) / 1_000_000

        impressions = int(metrics.get("impressions", 0))
        clicks = int(metrics.get("clicks", 0))
        cost = float(metrics.get("costMicros", 0)) / 1_000_000

        conversions = float(metrics.get("conversions", 0))
        conversion_value = float(metrics.get("conversionsValue", 0))
        all_conversions = float(metrics.get("allConversions", 0.0))
        all_conversions_value = float(metrics.get("allConversionsValue", 0.0))

        ctr = clicks / impressions if impressions else None
        cpc = cost / clicks if clicks else None
        cvr = conversions / clicks if clicks else None
        cpa = cost / conversions if conversions else None
        roas = conversion_value / cost if cost else None

        row_values = {
            "client_id": "d1e2971e-e7c9-4bfe-8594-e73cf2ddb927",
            "date": segments.get("date"),

            "campaign_id": str(campaign.get("id")),
            "campaign_name": campaign.get("name"),

            "ad_group_id": str(ad_group.get("id")),
            "ad_group_name": ad_group.get("name"),
            "criterion_id": str(criterion.get("criterionId")),
            "keyword_text": keyword.get("text"),
            "match_type": keyword.get("matchType"),

            "status": criterion.get("status"),
            "approval_status": criterion.get("approvalStatus"),
            "is_negative": criterion.get("negative", False),

            "cpc_bid": cpc_bid,

            "quality_score": quality.get("qualityScore"),
            "expected_ctr": quality.get("searchPredictedCtr"),
            "ad_relevance": quality.get("creativeQualityScore"),
            "landing_page_experience": quality.get("postClickQualityScore"),

            "impressions": impressions,
            "clicks": clicks,
            "cost": cost,
            "conversions": conversions,
            "conversion_value": conversion_value,
            "all_conversions": all_conversions,
            "all_conversion_value": all_conversions_value,

            "ctr": ctr,
            "cpc": cpc,
            "cvr": cvr,
            "cpa": cpa,
            "roas": roas,
        }

        data.append(row_values)

    return data




def transform_search_terms_daily_metrics(data):
    """Transform search term daily metrics."""

    if not data:
        print("No search term data to transform.")
        return []

    transformed_data = []

    for row in data:

        segments = row.get("segments", {})
        campaign = row.get("campaign", {})
        ad_group = row.get("adGroup", {})
        search_term_view = row.get("searchTermView", {})
        metrics = row.get("metrics", {})

        keyword = segments.get("keyword", {})
        keyword_info = keyword.get("info", {})

        criterion_resource_name = keyword.get("adGroupCriterion")
        criterion_id = criterion_resource_name.split("~")[-1]

        impressions = metrics.get("impressions", 0)
        clicks = metrics.get("clicks", 0)
        cost = metrics.get("costMicros", 0) / 1_000_000

        conversions = metrics.get("conversions", 0)
        conversion_value = metrics.get("conversionsValue", 0)

        all_conversions = metrics.get("allConversions", 0)
        all_conversion_value = metrics.get("allConversionsValue", 0)

        ctr = clicks / impressions if impressions else None
        cpc = cost / clicks if clicks else None
        cvr = conversions / clicks if clicks else None
        cpa = cost / conversions if conversions else None
        roas = conversion_value / cost if cost else None

        row_values = {
            "client_id": "d1e2971e-e7c9-4bfe-8594-e73cf2ddb927",
            "date": segments.get("date"),

            "campaign_id": str(campaign.get("id")),
            "campaign_name": campaign.get("name"),
            "ad_group_id": str(ad_group.get("id")),
            "ad_group_name": ad_group.get("name"),

            "search_term": search_term_view.get("searchTerm"),
            "targeting_status": search_term_view.get("status"),

            "criterion_id": criterion_id,
            "keyword_text": keyword_info.get("text"),
            "keyword_match_type": keyword_info.get("matchType"),
            "search_term_match_type": segments.get("searchTermMatchType"),

            "impressions": impressions,
            "clicks": clicks,
            "cost": cost,
            "conversions": conversions,
            "conversion_value": conversion_value,
            "all_conversions": all_conversions,
            "all_conversion_value": all_conversion_value,

            "ctr": ctr,
            "cpc": cpc,
            "cvr": cvr,
            "cpa": cpa,
            "roas": roas,
        }

        transformed_data.append(row_values)

    return transformed_data


def transform_ads_daily_metrics(data):
    """Transform ad daily metrics."""

    if not data:
        print("No ad data to transform.")
        return []

    transformed_data = []

    for row in data:

        segments = row.get("segments", {})
        campaign = row.get("campaign", {})
        ad_group = row.get("adGroup", {})
        ad_group_ad = row.get("adGroupAd", {})
        ad = ad_group_ad.get("ad", {})
        metrics = row.get("metrics", {})

        responsive_search_ad = ad.get("responsiveSearchAd", {})

        # Creative content
        headlines = [
            {
                "text": headline.get("text"),
                "pinned_field": headline.get("pinnedField")
            }
            for headline in responsive_search_ad.get("headlines", [])
        ]

        descriptions = [
            {
                "text": description.get("text"),
                "pinned_field": description.get("pinnedField")
            }
            for description in responsive_search_ad.get("descriptions", [])
        ]

        final_urls = ad.get("finalUrls", [])

        path1 = responsive_search_ad.get("path1")
        path2 = responsive_search_ad.get("path2")

        # Raw performance metrics
        impressions = metrics.get("impressions", 0)
        clicks = metrics.get("clicks", 0)
        cost = metrics.get("costMicros", 0) / 1_000_000

        conversions = metrics.get("conversions", 0)
        conversion_value = metrics.get("conversionsValue", 0)

        all_conversions = metrics.get("allConversions", 0)
        all_conversion_value = metrics.get("allConversionsValue", 0)

        # Derived metrics
        ctr = clicks / impressions if impressions else None
        cpc = cost / clicks if clicks else None
        cvr = conversions / clicks if clicks else None
        cpa = cost / conversions if conversions else None
        roas = conversion_value / cost if cost else None

        row_values = {
            "client_id": "d1e2971e-e7c9-4bfe-8594-e73cf2ddb927",
            "date": segments.get("date"),

            "campaign_id": str(campaign.get("id")),
            "campaign_name": campaign.get("name"),
            "ad_group_id": str(ad_group.get("id")),
            "ad_group_name": ad_group.get("name"),

            "ad_id": str(ad.get("id")),
            "ad_name": ad.get("name"),
            "ad_type": ad.get("type"),
            "ad_status": ad_group_ad.get("status"),
            "ad_strength": ad_group_ad.get("adStrength"),

            "headlines": headlines,
            "descriptions": descriptions,
            "final_urls": final_urls,
            "path1": path1,
            "path2": path2,
            "display_url": ad.get("displayUrl"),

            "impressions": impressions,
            "clicks": clicks,
            "cost": cost,
            "conversions": conversions,
            "conversion_value": conversion_value,
            "all_conversions": all_conversions,
            "all_conversion_value": all_conversion_value,

            "ctr": ctr,
            "cpc": cpc,
            "cvr": cvr,
            "cpa": cpa,
            "roas": roas,
        }

        transformed_data.append(row_values)

    return transformed_data

##LOAD fucntion

def load_conversions(rows: list[dict]):
    conn = psycopg2.connect(os.getenv("DATABASE_URL"))
    cur = conn.cursor()
    
    for row in rows:
        cur.execute("""
            INSERT INTO conversions (
                client_id,
                conversion_action_id,
                conversion_action_name,
                conversion_category,
                action_optimization,
                status,
                conversions,
                conversion_value,
                all_conversions,
                all_conversions_value,
                date
            ) VALUES (
                %(client_id)s,
                %(conversion_action_id)s,
                %(conversion_action_name)s,
                %(conversion_category)s,
                %(action_optimization)s,
                %(status)s,
                %(conversions)s,
                %(conversion_value)s,
                %(all_conversions)s,
                %(all_conversions_value)s,
                %(date)s
            )
            ON CONFLICT (client_id, conversion_action_id, date)
            DO UPDATE SET
                conversions = EXCLUDED.conversions,
                conversion_value = EXCLUDED.conversion_value,
                all_conversions = EXCLUDED.all_conversions,
                all_conversions_value = EXCLUDED.all_conversions_value,
                action_optimization = EXCLUDED.action_optimization,
                status = EXCLUDED.status
        """, row)
    
    conn.commit()
    cur.close()
    conn.close()
    print(f"Loaded {len(rows)} rows into conversions table.")

def load_campaigns(rows: list[dict]):
    if not rows:
        print("No campaign rows to load.")
        return

    conn = psycopg2.connect(os.getenv("DATABASE_URL"))

    try:
        with conn.cursor() as cur:
            for row in rows:
                cur.execute("""
                    INSERT INTO campaigns_daily (
                        client_id,
                        date,
                        campaign_id,
                        campaign_name,
                        channel_type,
                        channel_subtype,
                        status,
                        primary_status,
                        primary_status_reasons,
                        search_impression_share,
                        search_budget_lost_is,
                        search_rank_lost_is,
                        search_top_is,
                        search_abs_top_is,
                        budget_id,
                        budget_amount,
                        budget_period,
                        is_budget_shared,
                        budget_reference_count,
                        budget_delivery_method,
                        bidding_strategy_type,
                        target_cpa,
                        target_roas,
                        impressions,
                        clicks,
                        cost,
                        conversions,
                        conversion_value,
                        ctr,
                        cpc,
                        cvr,
                        cpa,
                        roas
                    )
                    VALUES (
                        %(client_id)s,
                        %(date)s,
                        %(campaign_id)s,
                        %(campaign_name)s,
                        %(channel_type)s,
                        %(channel_subtype)s,
                        %(status)s,
                        %(primary_status)s,
                        %(primary_status_reasons)s,
                        %(search_impression_share)s,
                        %(search_budget_lost_is)s,
                        %(search_rank_lost_is)s,
                        %(search_top_is)s,
                        %(search_abs_top_is)s,
                        %(budget_id)s,
                        %(budget_amount)s,
                        %(budget_period)s,
                        %(is_budget_shared)s,
                        %(budget_reference_count)s,
                        %(budget_delivery_method)s,
                        %(bidding_strategy_type)s,
                        %(target_cpa)s,
                        %(target_roas)s,
                        %(impressions)s,
                        %(clicks)s,
                        %(cost)s,
                        %(conversions)s,
                        %(conversion_value)s,
                        %(ctr)s,
                        %(cpc)s,
                        %(cvr)s,
                        %(cpa)s,
                        %(roas)s
                    )
                    ON CONFLICT (client_id, campaign_id, date)
                    DO UPDATE SET
                        campaign_name = EXCLUDED.campaign_name,
                        channel_type = EXCLUDED.channel_type,
                        channel_subtype = EXCLUDED.channel_subtype,
                        impressions = EXCLUDED.impressions,
                        clicks = EXCLUDED.clicks,
                        cost = EXCLUDED.cost,
                        conversions = EXCLUDED.conversions,
                        conversion_value = EXCLUDED.conversion_value,
                        ctr = EXCLUDED.ctr,
                        cpc = EXCLUDED.cpc,
                        cvr = EXCLUDED.cvr,
                        cpa = EXCLUDED.cpa,
                        roas = EXCLUDED.roas,
                        search_impression_share = EXCLUDED.search_impression_share,
                        search_budget_lost_is = EXCLUDED.search_budget_lost_is,
                        search_rank_lost_is = EXCLUDED.search_rank_lost_is,
                        search_top_is = EXCLUDED.search_top_is,
                        search_abs_top_is = EXCLUDED.search_abs_top_is,
                        last_checked = NOW()
                """, row)

        conn.commit()
        print(f"Loaded {len(rows)} rows into campaigns_daily.")

    except Exception:
        conn.rollback()
        raise

    finally:
        conn.close()

def load_ad_group(data:list[dict]):
    if not data:
        print("No Ad Group records to insert")
        return

    conn = psycopg2.connect(os.getenv("DATABASE_URL"))

    query = """
        INSERT INTO ad_groups_daily (
            client_id, date, campaign_id, campaign_name, ad_group_id, ad_group_name, type,
            status, primary_status, primary_status_reasons,
            cpc_bid, target_cpa, target_roas,
            effective_target_cpa, effective_target_cpa_source,
            effective_target_roas, effective_target_roas_source,
            optimized_targeting_enabled,
            impressions, clicks, cost, conversions, conversion_value,
            all_conversions, all_conversion_value,
            search_impression_share, search_rank_lost_is,
            top_impression_percentage, absolute_top_impression_percentage,
            ctr, cpc, cvr, cpa, roas
        )
        VALUES (
            %(client_id)s, %(date)s, %(campaign_id)s, %(campaign_name)s, %(ad_group_id)s,
            %(ad_group_name)s, %(type)s,
            %(status)s, %(primary_status)s, %(primary_status_reasons)s,
            %(cpc_bid)s, %(target_cpa)s, %(target_roas)s,
            %(effective_target_cpa)s, %(effective_target_cpa_source)s,
            %(effective_target_roas)s, %(effective_target_roas_source)s,
            %(optimized_targeting_enabled)s,
            %(impressions)s, %(clicks)s, %(cost)s, %(conversions)s,
            %(conversion_value)s, %(all_conversions)s, %(all_conversion_value)s,
            %(search_impression_share)s, %(search_rank_lost_is)s,
            %(top_impression_percentage)s, %(absolute_top_impression_percentage)s,
            %(ctr)s, %(cpc)s, %(cvr)s, %(cpa)s, %(roas)s
        )
        ON CONFLICT (client_id, ad_group_id, date)
        DO UPDATE SET
            impressions = EXCLUDED.impressions,
            clicks = EXCLUDED.clicks,
            cost = EXCLUDED.cost,
            conversions = EXCLUDED.conversions,
            conversion_value = EXCLUDED.conversion_value,
            all_conversions = EXCLUDED.all_conversions,
            all_conversion_value = EXCLUDED.all_conversion_value,
            search_impression_share = EXCLUDED.search_impression_share,
            search_rank_lost_is = EXCLUDED.search_rank_lost_is,
            top_impression_percentage = EXCLUDED.top_impression_percentage,
            absolute_top_impression_percentage = EXCLUDED.absolute_top_impression_percentage,
            ctr = EXCLUDED.ctr,
            cpc = EXCLUDED.cpc,
            cvr = EXCLUDED.cvr,
            cpa = EXCLUDED.cpa,
            roas = EXCLUDED.roas;
    """

    try:
        cur = conn.cursor()

        for row in data:
            cur.execute(query, row)

        conn.commit()
        print(f"Successfully loaded {len(data)} Ad Group records")

    except Exception as e:
        conn.rollback()
        print(f"Error loading Ad Group records: {e}")
        raise

    finally:
        cur.close()


def load_keyword(data: list[dict]):

    if not data:
        print("No Keyword records to insert")
        return

    conn = psycopg2.connect(os.getenv("DATABASE_URL"))

    query = """
        INSERT INTO keywords_daily (
            client_id, date,
            campaign_id, campaign_name,
            ad_group_id, ad_group_name,
            criterion_id, keyword_text, match_type,
            status, approval_status, is_negative,
            cpc_bid,
            quality_score, expected_ctr, ad_relevance, landing_page_experience,
            impressions, clicks, cost, conversions, conversion_value,
            all_conversions, all_conversion_value,
            ctr, cpc, cvr, cpa, roas
        )
        VALUES (
            %(client_id)s, %(date)s,
            %(campaign_id)s, %(campaign_name)s,
            %(ad_group_id)s, %(ad_group_name)s,
            %(criterion_id)s, %(keyword_text)s, %(match_type)s,
            %(status)s, %(approval_status)s, %(is_negative)s,
            %(cpc_bid)s,
            %(quality_score)s, %(expected_ctr)s, %(ad_relevance)s,
            %(landing_page_experience)s,
            %(impressions)s, %(clicks)s, %(cost)s,
            %(conversions)s, %(conversion_value)s,
            %(all_conversions)s, %(all_conversion_value)s,
            %(ctr)s, %(cpc)s, %(cvr)s, %(cpa)s, %(roas)s
        )
        ON CONFLICT (client_id, criterion_id, date)
        DO UPDATE SET
            impressions = EXCLUDED.impressions,
            clicks = EXCLUDED.clicks,
            cost = EXCLUDED.cost,
            conversions = EXCLUDED.conversions,
            conversion_value = EXCLUDED.conversion_value,
            all_conversions = EXCLUDED.all_conversions,
            all_conversion_value = EXCLUDED.all_conversion_value,
            ctr = EXCLUDED.ctr,
            cpc = EXCLUDED.cpc,
            cvr = EXCLUDED.cvr,
            cpa = EXCLUDED.cpa,
            roas = EXCLUDED.roas;
    """

    try:
        cur = conn.cursor()

        for row in data:
            cur.execute(query, row)

        conn.commit()
        print(f"Successfully loaded {len(data)} Keyword records")

    except Exception as e:
        conn.rollback()
        print(f"Error loading Keyword records: {e}")
        raise

    finally:
        cur.close()
        conn.close()


def load_search_terms_daily(data):
    """Load transformed search term daily metrics into PostgreSQL."""

    if not data:
        print("No search term data to load.")
        return

    conn = None
    cur = None

    try:
        conn = psycopg2.connect(os.getenv("DATABASE_URL"))
        cur = conn.cursor()

        query = """
            INSERT INTO search_terms_daily (
                client_id,
                date,
                campaign_id,
                campaign_name,
                ad_group_id,
                ad_group_name,
                search_term,
                targeting_status,
                criterion_id,
                keyword_text,
                keyword_match_type,
                search_term_match_type,
                impressions,
                clicks,
                cost,
                conversions,
                conversion_value,
                all_conversions,
                all_conversion_value,
                ctr,
                cpc,
                cvr,
                cpa,
                roas
            )
            VALUES (
                %(client_id)s,
                %(date)s,
                %(campaign_id)s,
                %(campaign_name)s,
                %(ad_group_id)s,
                %(ad_group_name)s,
                %(search_term)s,
                %(targeting_status)s,
                %(criterion_id)s,
                %(keyword_text)s,
                %(keyword_match_type)s,
                %(search_term_match_type)s,
                %(impressions)s,
                %(clicks)s,
                %(cost)s,
                %(conversions)s,
                %(conversion_value)s,
                %(all_conversions)s,
                %(all_conversion_value)s,
                %(ctr)s,
                %(cpc)s,
                %(cvr)s,
                %(cpa)s,
                %(roas)s
            )
            ON CONFLICT (
                client_id,
                date,
                ad_group_id,
                search_term,
                criterion_id,
                search_term_match_type
            )
            DO UPDATE SET
                impressions = EXCLUDED.impressions,
                clicks = EXCLUDED.clicks,
                cost = EXCLUDED.cost,
                conversions = EXCLUDED.conversions,
                conversion_value = EXCLUDED.conversion_value,
                all_conversions = EXCLUDED.all_conversions,
                all_conversion_value = EXCLUDED.all_conversion_value,
                ctr = EXCLUDED.ctr,
                cpc = EXCLUDED.cpc,
                cvr = EXCLUDED.cvr,
                cpa = EXCLUDED.cpa,
                roas = EXCLUDED.roas,
                last_checked = NOW();
        """

        for row in data:
            cur.execute(query, row)

        conn.commit()
        print(f"Successfully loaded {len(data)} search term records.")

    except Exception as e:
        if conn:
            conn.rollback()
        print(f"Error loading search term data: {e}")
        raise

    finally:
        if cur:
            cur.close()
        if conn:
            conn.close()


def load_ads_daily(data):
    """Load ad daily metrics into PostgreSQL."""

    if not data:
        print("No ad data to load.")
        return

    conn = None
    cur = None

    try:
        conn = psycopg2.connect(os.getenv("DATABASE_URL"))
        cur = conn.cursor()

        query = """
            INSERT INTO ads_daily (
                client_id,
                date,
                campaign_id,
                campaign_name,
                ad_group_id,
                ad_group_name,
                ad_id,
                ad_name,
                ad_type,
                ad_status,
                ad_strength,
                headlines,
                descriptions,
                final_urls,
                path1,
                path2,
                display_url,
                impressions,
                clicks,
                cost,
                conversions,
                conversion_value,
                all_conversions,
                all_conversion_value,
                ctr,
                cpc,
                cvr,
                cpa,
                roas
            )
            VALUES (
                %(client_id)s,
                %(date)s,
                %(campaign_id)s,
                %(campaign_name)s,
                %(ad_group_id)s,
                %(ad_group_name)s,
                %(ad_id)s,
                %(ad_name)s,
                %(ad_type)s,
                %(ad_status)s,
                %(ad_strength)s,
                %(headlines)s,
                %(descriptions)s,
                %(final_urls)s,
                %(path1)s,
                %(path2)s,
                %(display_url)s,
                %(impressions)s,
                %(clicks)s,
                %(cost)s,
                %(conversions)s,
                %(conversion_value)s,
                %(all_conversions)s,
                %(all_conversion_value)s,
                %(ctr)s,
                %(cpc)s,
                %(cvr)s,
                %(cpa)s,
                %(roas)s
            )
        """

        for row in data:
            row["headlines"] = Json(row["headlines"])
            row["descriptions"] = Json(row["descriptions"])
            row["final_urls"] = Json(row["final_urls"])
            cur.execute(query, row)

        conn.commit()
        print(f"Successfully loaded {len(data)} ad records.")

    except Exception as e:
        if conn:
            conn.rollback()
        print(f"Error loading ad data: {e}")
        raise

    finally:
        if cur:
            cur.close()
        if conn:
            conn.close()

def run_mock(mode: str = "backfill"):
    """
    mode: 'backfill' loads the backfill JSONs (Nov 3-16)
          'daily'    loads the daily JSONs (Nov 15-16, upsert test)
    """
    print(f"Starting mock ETL — mode: {mode}")

    # Conversions
    meta = get_conversion_action_metadata()
    metrics = get_daily_metrics(mode)
    rows = transform_conversion_action(meta, metrics)
    load_conversions(rows)

    # Campaigns
    raw = get_campaign_daily_metrics(mode)
    rows = transform_campaign_daily_metrics(raw)
    load_campaigns(rows)

    # Ad Groups
    raw = get_ad_group_daily_metrics(mode)
    rows = transform_ad_group_daily_metrics(raw)
    load_ad_group(rows)

    # Keywords
    raw = get_keyword_daily_metrics(mode)
    rows = transform_keyword(raw)
    load_keyword(rows)

    # Search Terms
    raw = get_search_terms_daily_metrics(mode)
    rows = transform_search_terms_daily_metrics(raw)
    load_search_terms_daily(rows)

    # Ads
    raw = get_ads_daily_metrics(mode)
    rows = transform_ads_daily_metrics(raw)
    load_ads_daily(rows)

    print(f"Mock ETL complete — mode: {mode}")


if __name__ == "__main__":
    run_mock("daily")