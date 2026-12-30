import os
import requests
import json
from dotenv import load_dotenv
import psycopg2
import os
import random
from psycopg2.extras import Json, execute_batch
from datetime import date, timedelta
from pathlib import Path
from datetime import date
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

load_dotenv()

CLIENT_ID = "d1e2971e-e7c9-4bfe-8594-e73cf2ddb927"
random.seed(42)

OUTPUT_DIR = Path(__file__).resolve().parent / "mock"
OUTPUT_DIR.mkdir(exist_ok=True)

CUSTOMER_ID = "7731902845"
BACKFILL_START = date(2026, 11, 1)
YESTERDAY = date.today() - timedelta(days=1)
TODAY = date.today()

MOCK_DIR = OUTPUT_DIR

def get_dates_for_mode(mode: str) -> list[str]:
    if mode == "backfill":
        start, end = BACKFILL_START, YESTERDAY
    else:
        start, end = YESTERDAY, TODAY
    days = (end - start).days + 1
    return [(start + timedelta(days=i)).isoformat() for i in range(days)]

def save_json(filename: str, results: list[dict]) -> list[dict]:
    path = MOCK_DIR / filename
    with open(path, "w") as f:
        json.dump({"results": results}, f, indent=2)
    print(f"Saved {len(results)} rows -> {path}")
    return results

#HELPERS

DATA_START = date(2026, 11, 1)
PI, FL, PD = "801000001", "801000002", "801000003"


def _rng(day_str: str, key: str) -> random.Random:
    """Same date and key always give the same numbers, so history never changes."""
    return random.Random(f"{day_str}:{key}")


def day_type(day_str: str, camp_id: str) -> str:
    roll = _rng(day_str, f"type:{camp_id}").random()
    if camp_id == PI and roll < 0.12:
        return "bad"
    if camp_id == PD and roll < 0.08:
        return "spike"
    return "normal"


def campaign_conversions(day_str: str) -> dict:
    day = date.fromisoformat(day_str)
    weekend = day.weekday() >= 5

    r = _rng(day_str, "conv:pi")
    if day_type(day_str, PI) == "bad":
        pi = r.randint(1, 2)
    else:
        pi = r.randint(5, 8) - (2 if weekend else 0)
        if (day - DATA_START).days >= 30:
            pi += 1

    fl = _rng(day_str, "conv:fl").choices([2, 3], weights=[6, 4])[0]

    r = _rng(day_str, "conv:pd")
    if day_type(day_str, PD) == "spike":
        pd = r.randint(3, 4)
    else:
        pd = r.choices([0, 1], weights=[7, 3])[0]

    return {PI: pi, FL: fl, PD: pd}


##EXTRACT LAYER

def get_conversion_action_metadata() -> dict:
    actions = [
        {
            "resourceName": f"customers/{CUSTOMER_ID}/conversionActions/901000001",
            "id": "901000001",
            "name": "Consultation Request",
            "category": "SUBMIT_LEAD_FORM",
            "type": "WEBPAGE",
            "origin": "WEBSITE",
            "primaryForGoal": True,
            "status": "ENABLED",
        },
        {
            "resourceName": f"customers/{CUSTOMER_ID}/conversionActions/901000002",
            "id": "901000002",
            "name": "Consultation Request - Form",
            "category": "SUBMIT_LEAD_FORM",
            "type": "WEBPAGE",
            "origin": "WEBSITE",
            "primaryForGoal": True,
            "status": "ENABLED",
        },
        {
            "resourceName": f"customers/{CUSTOMER_ID}/conversionActions/901000003",
            "id": "901000003",
            "name": "Phone Call",
            "category": "PHONE_CALL_LEAD",
            "type": "CLICK_TO_CALL",
            "origin": "GOOGLE_HOSTED",
            "primaryForGoal": True,
            "status": "ENABLED",
        },
        {
            "resourceName": f"customers/{CUSTOMER_ID}/conversionActions/901000004",
            "id": "901000004",
            "name": "WhatsApp Enquiry",
            "category": "CONTACT",
            "type": "WEBPAGE",
            "origin": "WEBSITE",
            "primaryForGoal": False,
            "status": "ENABLED",
        },
    ]

    raw = [{"conversionAction": ca} for ca in actions]
    save_json("mock_conversion_metadata.json", raw)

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
    dates = get_dates_for_mode(mode)
    results = []

    for day_str in dates:
        r = _rng(day_str, "actions")
        total = sum(campaign_conversions(day_str).values())

        call_conv = float(round(total * r.uniform(0.30, 0.45)))
        form_conv = float(total) - call_conv
        whatsapp_all_conv = float(r.randint(1, 2))

        # Anomaly 1: 901000002 (duplicate form tag) mirrors 901000001 Nov 1-9, then drops to 0.0 from Nov 10
        dup_form_conv = form_conv if day_str < "2026-11-10" else 0.0

        daily_rows = [
            ("901000001", form_conv, form_conv),
            ("901000002", dup_form_conv, dup_form_conv),
            ("901000003", call_conv, call_conv + 1.0),
            ("901000004", 0.0, whatsapp_all_conv),
        ]

        for action_id, conv, all_conv in daily_rows:
            results.append({
                "segments": {
                    "date": day_str,
                    "conversionAction": f"customers/{CUSTOMER_ID}/conversionActions/{action_id}",
                },
                "metrics": {
                    "conversions": f"{conv:.1f}",
                    "conversionsValue": "0.0",
                    "allConversions": f"{all_conv:.1f}",
                    "allConversionsValue": "0.0",
                },
            })

    return save_json(f"mock_conversion_{mode}.json", results)


def get_campaign_daily_metrics(mode: str) -> list[dict]:
    dates = get_dates_for_mode(mode)
    is_daily = mode == "daily"

    campaigns_spec = [
        {
            "id": "801000001",
            "name": "Personal Injury 2026",
            "biddingStrategyType": "MAXIMIZE_CONVERSIONS",
            "targetCpa": None,
            "maximizeConversions": {"targetCpaMicros": "0"},
            "budget": {
                "id": "701000001",
                "amountMicros": "3000000000",
                "period": "DAILY",
                "explicitlyShared": False,
                "referenceCount": 1,
                "deliveryMethod": "STANDARD",
            },
            # Clear winner: high volume, low CPA. Anomaly 3: heavily limited by budget
            "imp": (760, 900),
            "ctr": (0.070, 0.084),
            "cpc_m": (41_000_000, 47_000_000),
            "weekend": 0.75,
            "budget_lost_is": (0.70, 0.74),
            "rank_lost_is": (0.05, 0.08),
            "top_is": (0.65, 0.72),
            "abs_top_is": (0.29, 0.34),
        },
        {
            "id": "801000002",
            "name": "Family Law 2026",
            "biddingStrategyType": "TARGET_CPA",
            "targetCpa": {"targetCpaMicros": "600000000"},
            "maximizeConversions": None,
            "budget": {
                "id": "701000002",
                "amountMicros": "1600000000",
                "period": "DAILY",
                "explicitlyShared": False,
                "referenceCount": 1,
                "deliveryMethod": "STANDARD",
            },
            # Steady and ready to scale: consistent, losing share to budget, not rank
            "imp": (500, 530),
            "ctr": (0.070, 0.073),
            "cpc_m": (38_000_000, 40_000_000),
            "weekend": 0.95,
            "budget_lost_is": (0.31, 0.35),
            "rank_lost_is": (0.08, 0.11),
            "top_is": (0.55, 0.59),
            "abs_top_is": (0.22, 0.25),
        },
        {
            "id": "801000003",
            "name": "Property Disputes 2026",
            "biddingStrategyType": "MANUAL_CPC",
            "targetCpa": None,
            "maximizeConversions": None,
            "budget": {
                "id": "701000003",
                "amountMicros": "1500000000",
                "period": "DAILY",
                "explicitlyShared": False,
                "referenceCount": 1,
                "deliveryMethod": "STANDARD",
            },
            # Expensive and weak. Anomaly 4: loses 52-54% IS to rank
            "imp": (170, 225),
            "ctr": (0.048, 0.064),
            "cpc_m": (68_000_000, 82_000_000),
            "weekend": 0.75,
            "budget_lost_is": (0.01, 0.04),
            "rank_lost_is": (0.52, 0.54),
            "top_is": (0.35, 0.40),
            "abs_top_is": (0.12, 0.16),
        },
    ]

    results = []
    for day_str in dates:
        weekend = date.fromisoformat(day_str).weekday() >= 5
        conv_by_camp = campaign_conversions(day_str)

        for camp in campaigns_spec:
            r = _rng(day_str, f"camp:{camp['id']}")
            kind = day_type(day_str, camp["id"])

            impressions = r.randint(*camp["imp"])
            if weekend:
                impressions = round(impressions * camp["weekend"])
            ctr = r.uniform(*camp["ctr"])
            cpc = r.randint(*camp["cpc_m"])

            if kind == "bad":      # pricier clicks, fewer people clicking
                cpc = round(cpc * 1.2)
                ctr *= 0.85
            elif kind == "spike":  # a rare burst of demand
                impressions = round(impressions * 1.3)

            clicks = max(1, round(impressions * ctr))
            cost_micros = round((clicks * cpc) / 10_000_000) * 10_000_000
            conversions = float(conv_by_camp[camp["id"]])

            budget_lost_is = round(r.uniform(*camp["budget_lost_is"]), 2)
            rank_lost_is = round(r.uniform(*camp["rank_lost_is"]), 2)
            search_is = round(max(0.05, 1.0 - budget_lost_is - rank_lost_is), 2)
            top_is = round(r.uniform(*camp["top_is"]), 2)
            abs_top_is = round(r.uniform(*camp["abs_top_is"]), 2)

            if is_daily:
                campaign_obj = {
                    "id": camp["id"],
                    "name": camp["name"],
                    "status": "ENABLED",
                    "primaryStatus": "ELIGIBLE",
                    "primaryStatusReasons": [],
                    "advertisingChannelType": "SEARCH",
                    "advertisingChannelSubType": None,
                    "biddingStrategyType": camp["biddingStrategyType"],
                    "targetCpa": camp["targetCpa"],
                    "maximizeConversions": camp["maximizeConversions"],
                    "targetRoas": None,
                    "maximizeConversionValue": None,
                }
                budget_obj = camp["budget"]
            else:
                campaign_obj = {
                    "id": camp["id"],
                    "name": camp["name"],
                    "status": None,
                    "primaryStatus": None,
                    "primaryStatusReasons": None,
                    "advertisingChannelType": "SEARCH",
                    "advertisingChannelSubType": None,
                    "biddingStrategyType": None,
                    "targetCpa": None,
                    "maximizeConversions": None,
                    "targetRoas": None,
                    "maximizeConversionValue": None,
                }
                budget_obj = {
                    "id": None,
                    "amountMicros": None,
                    "period": None,
                    "explicitlyShared": None,
                    "referenceCount": None,
                    "deliveryMethod": None,
                }

            results.append({
                "segments": {"date": day_str},
                "campaign": campaign_obj,
                "campaignBudget": budget_obj,
                "metrics": {
                    "impressions": str(impressions),
                    "clicks": str(clicks),
                    "costMicros": str(cost_micros),
                    "conversions": f"{conversions:.1f}",
                    "conversionsValue": "0.0",
                    "searchImpressionShare": f"{search_is:.2f}",
                    "searchBudgetLostImpressionShare": f"{budget_lost_is:.2f}",
                    "searchRankLostImpressionShare": f"{rank_lost_is:.2f}",
                    "topImpressionPercentage": f"{top_is:.2f}",
                    "absoluteTopImpressionPercentage": f"{abs_top_is:.2f}",
                },
            })

    return save_json(f"mock_campaigns_{mode}.json", results)


def get_ad_group_daily_metrics(mode: str) -> list[dict]:
    dates = get_dates_for_mode(mode)
    is_daily = mode == "daily"

    # Load generated campaign rows for this mode so Ad Group spend & conversions sum up 1:1
    camp_path = MOCK_DIR / f"mock_campaigns_{mode}.json"
    with open(camp_path, "r") as f:
        camp_rows = json.load(f).get("results", [])

    camp_by_day_id = {
        (r["segments"]["date"], r["campaign"]["id"]): r["metrics"]
        for r in camp_rows
    }

    ad_groups_spec = [
        {
            "id": "601000001",
            "name": "Road Accidents",
            "campaign_id": "801000001",
            "campaign_name": "Personal Injury 2026",
            "share": 0.63,
            "conv_weight": 0.68,
            "cpcBidMicros": None,
            "targetCpaMicros": None,
            "effectiveTargetCpaMicros": "0",
            "effectiveTargetCpaSource": "CAMPAIGN",
            "search_is": (0.26, 0.30),
            "rank_lost_is": (0.05, 0.08),
            "top_is": (0.68, 0.74),
            "abs_top_is": (0.30, 0.35),
        },
        {
            "id": "601000002",
            "name": "Workplace Injuries",
            "campaign_id": "801000001",
            "campaign_name": "Personal Injury 2026",
            "share": 0.37,
            "conv_weight": 0.32,
            "cpcBidMicros": None,
            "targetCpaMicros": None,
            "effectiveTargetCpaMicros": "0",
            "effectiveTargetCpaSource": "CAMPAIGN",
            "search_is": (0.28, 0.33),
            "rank_lost_is": (0.06, 0.09),
            "top_is": (0.60, 0.66),
            "abs_top_is": (0.25, 0.30),
        },
        {
            "id": "601000003",
            "name": "Divorce Proceedings",
            "campaign_id": "801000002",
            "campaign_name": "Family Law 2026",
            "share": 0.61,
            "conv_weight": 0.62,
            "cpcBidMicros": None,
            "targetCpaMicros": None,
            "effectiveTargetCpaMicros": "600000000",
            "effectiveTargetCpaSource": "CAMPAIGN",
            "search_is": (0.62, 0.66),
            "rank_lost_is": (0.16, 0.20),
            "top_is": (0.55, 0.60),
            "abs_top_is": (0.22, 0.26),
        },
        {
            "id": "601000004",
            "name": "Child Custody",
            "campaign_id": "801000002",
            "campaign_name": "Family Law 2026",
            "share": 0.39,
            "conv_weight": 0.38,
            "cpcBidMicros": None,
            # Anomaly 6: overrides campaign target CPA (600M -> 700M)
            "targetCpaMicros": "700000000",
            "effectiveTargetCpaMicros": "700000000",
            "effectiveTargetCpaSource": "AD_GROUP",
            "search_is": (0.55, 0.60),
            "rank_lost_is": (0.21, 0.25),
            "top_is": (0.48, 0.54),
            "abs_top_is": (0.18, 0.22),
        },
        {
            "id": "601000005",
            "name": "Land Disputes",
            "campaign_id": "801000003",
            "campaign_name": "Property Disputes 2026",
            "share": 1.00,
            "conv_weight": 1.00,
            "cpcBidMicros": "650000000",
            "targetCpaMicros": None,
            "effectiveTargetCpaMicros": None,
            "effectiveTargetCpaSource": None,
            "search_is": (0.42, 0.46),
            "rank_lost_is": (0.52, 0.54),
            "top_is": (0.35, 0.40),
            "abs_top_is": (0.12, 0.16),
        },
    ]

    # Group ad groups by campaign_id so each day's split sums exactly to the campaign total
    ags_by_camp = {}
    for ag in ad_groups_spec:
        ags_by_camp.setdefault(ag["campaign_id"], []).append(ag)

    results = []
    for day_str in dates:
        for camp_id, ag_list in ags_by_camp.items():
            c_metrics = camp_by_day_id[(day_str, camp_id)]
            tot_imp = int(c_metrics["impressions"])
            tot_clicks = int(c_metrics["clicks"])
            tot_cost = int(c_metrics["costMicros"])
            tot_conv = int(float(c_metrics["conversions"]))

            rem_imp, rem_clicks, rem_cost = tot_imp, tot_clicks, tot_cost

            r = _rng(day_str, f"adgroups:{camp_id}")

            # hand out each conversion one by one, so the parts always add up
            conv_by_ag = {ag["id"]: 0 for ag in ag_list}
            weights = [ag["conv_weight"] for ag in ag_list]
            for _ in range(tot_conv):
                winner = r.choices(ag_list, weights=weights)[0]
                conv_by_ag[winner["id"]] += 1

            for idx, ag in enumerate(ag_list):
                is_last = idx == len(ag_list) - 1

                if is_last:
                    imp = rem_imp
                    clicks = rem_clicks
                    cost_micros = rem_cost
                else:
                    share = ag["share"] + r.uniform(-0.05, 0.05)  # the split moves a little each day
                    imp = round(tot_imp * share)
                    clicks = round(tot_clicks * share)
                    cost_micros = round((tot_cost * share) / 10_000_000) * 10_000_000

                    rem_imp -= imp
                    rem_clicks -= clicks
                    rem_cost -= cost_micros

                conv = conv_by_ag[ag["id"]]

                search_is = round(r.uniform(*ag["search_is"]), 2)
                rank_lost_is = round(r.uniform(*ag["rank_lost_is"]), 2)
                top_is = round(r.uniform(*ag["top_is"]), 2)
                abs_top_is = round(r.uniform(*ag["abs_top_is"]), 2)

                if is_daily:
                    ad_group_obj = {
                        "id": ag["id"],
                        "name": ag["name"],
                        "type": "SEARCH_STANDARD",
                        "status": "ENABLED",
                        "primaryStatus": "ELIGIBLE",
                        "primaryStatusReasons": [],
                        "cpcBidMicros": ag["cpcBidMicros"],
                        "targetCpaMicros": ag["targetCpaMicros"],
                        "targetRoas": None,
                        "effectiveTargetCpaMicros": ag["effectiveTargetCpaMicros"],
                        "effectiveTargetCpaSource": ag["effectiveTargetCpaSource"],
                        "effectiveTargetRoas": None,
                        "effectiveTargetRoasSource": None,
                        "optimizedTargetingEnabled": False,
                    }
                else:
                    ad_group_obj = {
                        "id": ag["id"],
                        "name": ag["name"],
                        "type": "SEARCH_STANDARD",
                        "status": None,
                        "primaryStatus": None,
                        "primaryStatusReasons": None,
                        "cpcBidMicros": None,
                        "targetCpaMicros": None,
                        "targetRoas": None,
                        "effectiveTargetCpaMicros": None,
                        "effectiveTargetCpaSource": None,
                        "effectiveTargetRoas": None,
                        "effectiveTargetRoasSource": None,
                        "optimizedTargetingEnabled": None,
                    }

                results.append({
                    "segments": {"date": day_str},
                    "campaign": {
                        "id": ag["campaign_id"],
                        "name": ag["campaign_name"],
                        "advertisingChannelType": "SEARCH",
                        "advertisingChannelSubType": None,
                    },
                    "adGroup": ad_group_obj,
                    "metrics": {
                        "impressions": str(imp),
                        "clicks": str(clicks),
                        "costMicros": str(cost_micros),
                        "conversions": f"{float(conv):.1f}",
                        "conversionsValue": "0.0",
                        "allConversions": f"{float(conv):.1f}",
                        "allConversionsValue": "0.0",
                        "searchImpressionShare": f"{search_is:.2f}",
                        "searchRankLostImpressionShare": f"{rank_lost_is:.2f}",
                        "topImpressionPercentage": f"{top_is:.2f}",
                        "absoluteTopImpressionPercentage": f"{abs_top_is:.2f}",
                    },
                })

    return save_json(f"mock_ad_group_{mode}.json", results)


def get_keyword_daily_metrics(mode: str) -> list[dict]:
    dates = get_dates_for_mode(mode)

    # Load generated ad group rows for this mode so Keyword spend & conversions sum up 1:1
    ag_path = MOCK_DIR / f"mock_ad_group_{mode}.json"
    with open(ag_path, "r") as f:
        ag_rows = json.load(f).get("results", [])

    ag_by_day_id = {
        (r["segments"]["date"], r["adGroup"]["id"]): r["metrics"]
        for r in ag_rows
    }

    keywords_spec = [
        # Road Accidents (601000001) - Personal Injury 2026 (801000001)
        {"id": "501000001", "text": "road accident lawyer", "match": "EXACT", "ag_id": "601000001", "ag_name": "Road Accidents", "ag_cpc": None, "camp_id": "801000001", "camp_name": "Personal Injury 2026", "bidding": "MAXIMIZE_CONVERSIONS", "share": 0.45, "conv_weight": 0.62, "qs": 8, "pctr": "ABOVE_AVERAGE", "cre": "ABOVE_AVERAGE", "lp": "AVERAGE"},
        {"id": "501000002", "text": "accident compensation claim", "match": "PHRASE", "ag_id": "601000001", "ag_name": "Road Accidents", "ag_cpc": None, "camp_id": "801000001", "camp_name": "Personal Injury 2026", "bidding": "MAXIMIZE_CONVERSIONS", "share": 0.35, "conv_weight": 0.32, "qs": 7, "pctr": "AVERAGE", "cre": "AVERAGE", "lp": "AVERAGE"},
        {"id": "501000003", "text": "personal injury attorney", "match": "BROAD", "ag_id": "601000001", "ag_name": "Road Accidents", "ag_cpc": None, "camp_id": "801000001", "camp_name": "Personal Injury 2026", "bidding": "MAXIMIZE_CONVERSIONS", "share": 0.20, "conv_weight": 0.06, "qs": 6, "pctr": "AVERAGE", "cre": "AVERAGE", "lp": "BELOW_AVERAGE"},
        # Workplace Injuries (601000002) - Personal Injury 2026 (801000001)
        {"id": "501000004", "text": "workplace injury claim", "match": "EXACT", "ag_id": "601000002", "ag_name": "Workplace Injuries", "ag_cpc": None, "camp_id": "801000001", "camp_name": "Personal Injury 2026", "bidding": "MAXIMIZE_CONVERSIONS", "share": 0.58, "conv_weight": 0.70, "qs": 7, "pctr": "AVERAGE", "cre": "ABOVE_AVERAGE", "lp": "AVERAGE"},
        {"id": "501000005", "text": "employee accident lawyer", "match": "PHRASE", "ag_id": "601000002", "ag_name": "Workplace Injuries", "ag_cpc": None, "camp_id": "801000001", "camp_name": "Personal Injury 2026", "bidding": "MAXIMIZE_CONVERSIONS", "share": 0.42, "conv_weight": 0.30, "qs": 6, "pctr": "AVERAGE", "cre": "AVERAGE", "lp": "AVERAGE"},
        # Divorce Proceedings (601000003) - Family Law 2026 (801000002)
        {"id": "501000006", "text": "divorce lawyer pune", "match": "EXACT", "ag_id": "601000003", "ag_name": "Divorce Proceedings", "ag_cpc": None, "camp_id": "801000002", "camp_name": "Family Law 2026", "bidding": "TARGET_CPA", "share": 0.65, "conv_weight": 0.75, "qs": 8, "pctr": "ABOVE_AVERAGE", "cre": "ABOVE_AVERAGE", "lp": "ABOVE_AVERAGE"},
        {"id": "501000007", "text": "divorce attorney fees", "match": "PHRASE", "ag_id": "601000003", "ag_name": "Divorce Proceedings", "ag_cpc": None, "camp_id": "801000002", "camp_name": "Family Law 2026", "bidding": "TARGET_CPA", "share": 0.35, "conv_weight": 0.25, "qs": 6, "pctr": "AVERAGE", "cre": "AVERAGE", "lp": "AVERAGE"},
        # Child Custody (601000004) - Family Law 2026 (801000002)
        {"id": "501000008", "text": "child custody lawyer", "match": "EXACT", "ag_id": "601000004", "ag_name": "Child Custody", "ag_cpc": None, "camp_id": "801000002", "camp_name": "Family Law 2026", "bidding": "TARGET_CPA", "share": 0.62, "conv_weight": 0.72, "qs": 7, "pctr": "ABOVE_AVERAGE", "cre": "AVERAGE", "lp": "AVERAGE"},
        {"id": "501000009", "text": "child custody legal advice", "match": "PHRASE", "ag_id": "601000004", "ag_name": "Child Custody", "ag_cpc": None, "camp_id": "801000002", "camp_name": "Family Law 2026", "bidding": "TARGET_CPA", "share": 0.38, "conv_weight": 0.28, "qs": 6, "pctr": "AVERAGE", "cre": "AVERAGE", "lp": "AVERAGE"},
        # Land Disputes (601000005) - Property Disputes 2026 (801000003)
        {"id": "501000010", "text": "property dispute lawyer", "match": "EXACT", "ag_id": "601000005", "ag_name": "Land Disputes", "ag_cpc": "650000000", "camp_id": "801000003", "camp_name": "Property Disputes 2026", "bidding": "MANUAL_CPC", "share": 0.32, "conv_weight": 0.75, "qs": 6, "pctr": "AVERAGE", "cre": "AVERAGE", "lp": "AVERAGE"},
        # Anomaly 5: free lawyer consultation (501000011) -> QS 4, all BELOW_AVERAGE, 0 conversions every day
        {"id": "501000011", "text": "free lawyer consultation", "match": "BROAD", "ag_id": "601000005", "ag_name": "Land Disputes", "ag_cpc": "650000000", "camp_id": "801000003", "camp_name": "Property Disputes 2026", "bidding": "MANUAL_CPC", "share": 0.48, "conv_weight": 0.00, "qs": 4, "pctr": "BELOW_AVERAGE", "cre": "BELOW_AVERAGE", "lp": "BELOW_AVERAGE"},
        {"id": "501000012", "text": "land dispute legal help", "match": "PHRASE", "ag_id": "601000005", "ag_name": "Land Disputes", "ag_cpc": "650000000", "camp_id": "801000003", "camp_name": "Property Disputes 2026", "bidding": "MANUAL_CPC", "share": 0.20, "conv_weight": 0.25, "qs": 5, "pctr": "AVERAGE", "cre": "BELOW_AVERAGE", "lp": "AVERAGE"},
    ]

    kws_by_ag = {}
    for kw in keywords_spec:
        kws_by_ag.setdefault(kw["ag_id"], []).append(kw)

    results = []
    for day_str in dates:
        for ag_id, kw_list in kws_by_ag.items():
            ag_metrics = ag_by_day_id[(day_str, ag_id)]
            tot_imp = int(ag_metrics["impressions"])
            tot_clicks = int(ag_metrics["clicks"])
            tot_cost = int(ag_metrics["costMicros"])
            tot_conv = int(float(ag_metrics["conversions"]))

            rem_imp, rem_clicks, rem_cost = tot_imp, tot_clicks, tot_cost

            r = _rng(day_str, f"keywords:{ag_id}")

            # hand out each conversion one by one; a weight of 0 never gets one
            conv_by_kw = {kw["id"]: 0 for kw in kw_list}
            weights = [kw["conv_weight"] for kw in kw_list]
            for _ in range(tot_conv):
                winner = r.choices(kw_list, weights=weights)[0]
                conv_by_kw[winner["id"]] += 1

            for idx, kw in enumerate(kw_list):
                is_last = idx == len(kw_list) - 1

                if is_last:
                    imp = rem_imp
                    clicks = rem_clicks
                    cost_micros = rem_cost
                else:
                    share = kw["share"] + r.uniform(-0.04, 0.04)
                    imp = round(tot_imp * share)
                    clicks = round(tot_clicks * share)
                    cost_micros = round((tot_cost * share) / 10_000_000) * 10_000_000

                    rem_imp -= imp
                    rem_clicks -= clicks
                    rem_cost -= cost_micros

                conv = conv_by_kw[kw["id"]]

                results.append({
                    "segments": {"date": day_str},
                    "campaign": {
                        "id": kw["camp_id"],
                        "name": kw["camp_name"],
                        "biddingStrategyType": kw["bidding"],
                    },
                    "adGroup": {
                        "id": kw["ag_id"],
                        "name": kw["ag_name"],
                        "cpcBidMicros": kw["ag_cpc"],
                    },
                    "adGroupCriterion": {
                        "criterionId": kw["id"],
                        "keyword": {"text": kw["text"], "matchType": kw["match"]},
                        "status": "ENABLED",
                        "approvalStatus": "APPROVED",
                        "negative": False,
                        "cpcBidMicros": None,
                        "qualityInfo": {
                            "qualityScore": kw["qs"],
                            "searchPredictedCtr": kw["pctr"],
                            "creativeQualityScore": kw["cre"],
                            "postClickQualityScore": kw["lp"],
                        },
                    },
                    "metrics": {
                        "impressions": str(imp),
                        "clicks": str(clicks),
                        "costMicros": str(cost_micros),
                        "conversions": f"{float(conv):.1f}",
                        "conversionsValue": "0.0",
                        "allConversions": f"{float(conv):.1f}",
                        "allConversionsValue": "0.0",
                    },
                })

    return save_json(f"mock_keyword_{mode}.json", results)

def get_search_terms_daily_metrics(mode: str) -> list[dict]:
    dates = get_dates_for_mode(mode)

    # Load generated keyword rows for this mode so Search Term metrics roll up cleanly
    kw_path = MOCK_DIR / f"mock_keyword_{mode}.json"
    with open(kw_path, "r") as f:
        kw_rows = json.load(f).get("results", [])

    kw_by_day_id = {
        (r["segments"]["date"], r["adGroupCriterion"]["criterionId"]): r
        for r in kw_rows
    }

    search_terms_spec = {
        "501000001": [
            {"term": "road accident lawyer pune", "status": "ADDED", "st_match": "EXACT", "share": 0.55},
            {"term": "road accident lawyer delhi", "status": "NONE", "st_match": "EXACT", "share": 0.45},
        ],
        "501000002": [
            {"term": "accident compensation claim lawyer india", "status": "NONE", "st_match": "PHRASE", "share": 0.54},
            {"term": "how to file accident compensation claim", "status": "NONE", "st_match": "PHRASE", "share": 0.46},
        ],
        "501000003": [
            {"term": "personal injury attorney fees india", "status": "NONE", "st_match": "BROAD", "share": 0.60},
            {"term": "best injury advocate near me", "status": "NONE", "st_match": "BROAD", "share": 0.40},
        ],
        "501000004": [
            {"term": "workplace injury compensation claim", "status": "ADDED", "st_match": "EXACT", "share": 1.00},
        ],
        "501000005": [
            {"term": "employee accident claim lawyer pune", "status": "NONE", "st_match": "PHRASE", "share": 1.00},
        ],
        "501000006": [
            {"term": "divorce lawyer pune fees", "status": "ADDED", "st_match": "EXACT", "share": 0.60},
            {"term": "mutual divorce advocate pune", "status": "NONE", "st_match": "EXACT", "share": 0.40},
        ],
        "501000007": [
            {"term": "how much does divorce cost in india", "status": "NONE", "st_match": "PHRASE", "share": 1.00},
        ],
        "501000008": [
            {"term": "child custody lawyer pune", "status": "ADDED", "st_match": "EXACT", "share": 1.00},
        ],
        "501000009": [
            {"term": "child custody legal advice india", "status": "NONE", "st_match": "PHRASE", "share": 1.00},
        ],
        "501000010": [
            {"term": "property dispute lawyer pune", "status": "ADDED", "st_match": "EXACT", "share": 1.00},
        ],
        # Anomaly 5: exact 3 mandated search terms for 'free lawyer consultation', 0 conversions always
        "501000011": [
            {"term": "free legal advice online india", "status": "NONE", "st_match": "BROAD", "share": 0.40},
            {"term": "free lawyer helpline india", "status": "NONE", "st_match": "BROAD", "share": 0.35},
            {"term": "legal help free of charge", "status": "NONE", "st_match": "BROAD", "share": 0.25},
        ],
        "501000012": [
            {"term": "land dispute legal help pune", "status": "NONE", "st_match": "PHRASE", "share": 1.00},
        ],
    }

    results = []
    for day_str in dates:
        for crit_id, terms in search_terms_spec.items():
            kw_row = kw_by_day_id[(day_str, crit_id)]
            camp = kw_row["campaign"]
            ag = kw_row["adGroup"]
            kw_info = kw_row["adGroupCriterion"]["keyword"]
            k_metrics = kw_row["metrics"]

            tot_imp = int(k_metrics["impressions"])
            tot_clicks = int(k_metrics["clicks"])
            tot_cost = int(k_metrics["costMicros"])
            tot_conv = int(float(k_metrics["conversions"]))

            rem_imp, rem_clicks, rem_cost, rem_conv = tot_imp, tot_clicks, tot_cost, tot_conv

            for idx, st in enumerate(terms):
                is_last = idx == len(terms) - 1

                if is_last:
                    imp = rem_imp
                    clicks = rem_clicks
                    cost_micros = rem_cost
                    conv = rem_conv
                else:
                    imp = round(tot_imp * st["share"])
                    clicks = round(tot_clicks * st["share"])
                    cost_micros = round((tot_cost * st["share"]) / 10_000_000) * 10_000_000
                    conv = min(rem_conv, max(0, round(tot_conv * st["share"])))

                    rem_imp -= imp
                    rem_clicks -= clicks
                    rem_cost -= cost_micros
                    rem_conv -= conv

                results.append({
                    "segments": {
                        "date": day_str,
                        "keyword": {
                            "adGroupCriterion": f"customers/{CUSTOMER_ID}/adGroupCriteria/{ag['id']}~{crit_id}",
                            "info": {
                                "text": kw_info["text"],
                                "matchType": kw_info["matchType"],
                            },
                        },
                        "searchTermMatchType": st["st_match"],
                    },
                    "searchTermView": {
                        "searchTerm": st["term"],
                        "status": st["status"],
                    },
                    "campaign": {
                        "id": camp["id"],
                        "name": camp["name"],
                    },
                    "adGroup": {
                        "id": ag["id"],
                        "name": ag["name"],
                    },
                    "metrics": {
                        "impressions": imp,
                        "clicks": clicks,
                        "costMicros": cost_micros,
                        "conversions": float(conv),
                        "conversionsValue": 0.0,
                        "allConversions": float(conv),
                        "allConversionsValue": 0.0,
                    },
                })

    return save_json(f"mock_search_{mode}.json", results)


def get_ads_daily_metrics(mode: str) -> list[dict]:
    dates = get_dates_for_mode(mode)

    # Load generated ad group rows for this mode (1 RSA per ad group -> 1:1 metrics)
    ag_path = MOCK_DIR / f"mock_ad_group_{mode}.json"
    with open(ag_path, "r") as f:
        ag_rows = json.load(f).get("results", [])

    ag_by_day_id = {
        (r["segments"]["date"], r["adGroup"]["id"]): r["metrics"]
        for r in ag_rows
    }

    ads_spec = [
        {
            "ad_id": "401000001",
            "ad_name": "Road Accident Lawyer Ad",
            "ad_strength": "EXCELLENT",
            "camp_id": "801000001",
            "camp_name": "Personal Injury 2026",
            "ag_id": "601000001",
            "ag_name": "Road Accidents",
            "finalUrls": ["https://www.meridianlegal.in/road-accident"],
            "displayUrl": "meridianlegal.in/Road-Accident",
            "path1": "Accident",
            "path2": "Lawyer",
            "headlines": [
                {"text": "Injured in a Road Accident?", "pinnedField": "HEADLINE_1"},
                {"text": "Expert Accident Lawyers Pune", "pinnedField": None},
                {"text": "Free Case Evaluation Today", "pinnedField": None},
            ],
            "descriptions": [
                {"text": "Experienced road accident lawyers fighting for your compensation. No win, no fee.", "pinnedField": None},
                {"text": "Get expert legal advice today. Call us for a free consultation.", "pinnedField": None},
            ],
        },
        {
            "ad_id": "401000002",
            "ad_name": "Workplace Injury Ad",
            "ad_strength": "GOOD",
            "camp_id": "801000001",
            "camp_name": "Personal Injury 2026",
            "ag_id": "601000002",
            "ag_name": "Workplace Injuries",
            "finalUrls": ["https://www.meridianlegal.in/workplace-injury"],
            "displayUrl": "meridianlegal.in/Workplace-Injury",
            "path1": "Workplace",
            "path2": "Injury",
            "headlines": [
                {"text": "Hurt at Work? We Can Help", "pinnedField": "HEADLINE_1"},
                {"text": "Workplace Injury Specialists", "pinnedField": None},
                {"text": "No Win No Fee Lawyers", "pinnedField": None},
            ],
            "descriptions": [
                {"text": "Suffered a workplace injury? Our specialists will fight for your rights.", "pinnedField": None},
                {"text": "Expert workplace injury lawyers. Get the compensation you deserve.", "pinnedField": None},
            ],
        },
        {
            "ad_id": "401000003",
            "ad_name": "Divorce Lawyer Ad",
            "ad_strength": "EXCELLENT",
            "camp_id": "801000002",
            "camp_name": "Family Law 2026",
            "ag_id": "601000003",
            "ag_name": "Divorce Proceedings",
            "finalUrls": ["https://www.meridianlegal.in/divorce"],
            "displayUrl": "meridianlegal.in/Divorce-Lawyer",
            "path1": "Divorce",
            "path2": "Lawyer",
            "headlines": [
                {"text": "Trusted Divorce Lawyers Pune", "pinnedField": "HEADLINE_1"},
                {"text": "Compassionate Legal Support", "pinnedField": None},
                {"text": "Speak to a Lawyer Today", "pinnedField": None},
            ],
            "descriptions": [
                {"text": "Experienced family law attorneys guiding you through divorce with care.", "pinnedField": None},
                {"text": "Confidential legal consultation in Pune. Book your appointment today.", "pinnedField": None},
            ],
        },
        {
            "ad_id": "401000004",
            "ad_name": "Child Custody Ad",
            "ad_strength": "GOOD",
            "camp_id": "801000002",
            "camp_name": "Family Law 2026",
            "ag_id": "601000004",
            "ag_name": "Child Custody",
            "finalUrls": ["https://www.meridianlegal.in/child-custody"],
            "displayUrl": "meridianlegal.in/Child-Custody",
            "path1": "Child",
            "path2": "Custody",
            "headlines": [
                {"text": "Child Custody Lawyers Pune", "pinnedField": "HEADLINE_1"},
                {"text": "Protecting Parental Rights", "pinnedField": None},
                {"text": "Dedicated Family Advocates", "pinnedField": None},
            ],
            "descriptions": [
                {"text": "Focused legal representation for child custody and visitation rights.", "pinnedField": None},
                {"text": "Put your child's future first. Consult our Pune family lawyers today.", "pinnedField": None},
            ],
        },
        {
            "ad_id": "401000005",
            "ad_name": "Property Dispute Ad",
            "ad_strength": "AVERAGE",
            "camp_id": "801000003",
            "camp_name": "Property Disputes 2026",
            "ag_id": "601000005",
            "ag_name": "Land Disputes",
            "finalUrls": ["https://www.meridianlegal.in/property-disputes"],
            "displayUrl": "meridianlegal.in/Property-Law",
            "path1": "Property",
            "path2": "Disputes",
            "headlines": [
                {"text": "Property Dispute Lawyers Pune", "pinnedField": "HEADLINE_1"},
                {"text": "Land & Title Litigation Experts", "pinnedField": None},
                {"text": "Resolve Property Claims Fast", "pinnedField": None},
            ],
            "descriptions": [
                {"text": "Trusted civil lawyers for land disputes, title issues, and partition suits.", "pinnedField": None},
                {"text": "Get clarity on your property rights. Schedule a legal review in Pune.", "pinnedField": None},
            ],
        },
    ]

    results = []
    for day_str in dates:
        for ad in ads_spec:
            ag_m = ag_by_day_id[(day_str, ad["ag_id"])]

            results.append({
                "segments": {"date": day_str},
                "campaign": {"id": ad["camp_id"], "name": ad["camp_name"]},
                "adGroup": {"id": ad["ag_id"], "name": ad["ag_name"]},
                "adGroupAd": {
                    "status": "ENABLED",
                    "adStrength": ad["ad_strength"],
                    "ad": {
                        "id": ad["ad_id"],
                        "name": ad["ad_name"],
                        "type": "RESPONSIVE_SEARCH_AD",
                        "finalUrls": ad["finalUrls"],
                        "displayUrl": ad["displayUrl"],
                        "responsiveSearchAd": {
                            "headlines": ad["headlines"],
                            "descriptions": ad["descriptions"],
                            "path1": ad["path1"],
                            "path2": ad["path2"],
                        },
                    },
                },
                "metrics": {
                    "impressions": int(ag_m["impressions"]),
                    "clicks": int(ag_m["clicks"]),
                    "costMicros": int(ag_m["costMicros"]),
                    "conversions": float(ag_m["conversions"]),
                    "conversionsValue": 0.0,
                    "allConversions": float(ag_m["allConversions"]),
                    "allConversionsValue": 0.0,
                },
            })

    return save_json(f"mock_ads_{mode}.json", results)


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

        row = {
            "client_id": "d1e2971e-e7c9-4bfe-8594-e73cf2ddb927",
            "date": segments.get("date", None),
            "campaign_id": campaign.get("id", None),
            "campaign_name": campaign.get("name", None),
            "channel_type": campaign.get("advertisingChannelType", None),
            "channel_subtype": campaign.get("advertisingChannelSubType", None),
            "status": None,
            "primary_status": None,
            "primary_status_reasons": None,
            "search_impression_share": metrics.get("searchImpressionShare", None),
            "search_budget_lost_is": metrics.get("searchBudgetLostImpressionShare", None),
            "search_rank_lost_is": metrics.get("searchRankLostImpressionShare", None),
            "search_top_is": metrics.get("topImpressionPercentage", None),
            "search_abs_top_is": metrics.get("absoluteTopImpressionPercentage", None),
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
            "budget_id": None,
            "budget_amount": None,
            "budget_period": None,
            "is_budget_shared": None,
            "budget_reference_count": None,
            "budget_delivery_method": None,
            "bidding_strategy_type": None,
            "target_cpa": None,
            "target_roas": None,
        }

        data.append(row)

    return data

def transform_ad_group_daily_metrics(metrics_data: list[dict]) -> list[dict]:
    if not metrics_data:
        print("No Ad Group metric records found")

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
            "date": segments.get("date", None),

            "campaign_id": campaign.get("id", None),
            "campaign_name": campaign.get("name", None),
            "ad_group_id": ad_group.get("id", None),
            "ad_group_name": ad_group.get("name", None),
            "type": ad_group.get("type", None),

            "status": None,
            "primary_status": None,
            "primary_status_reasons": None,

            "cpc_bid": None,
            "target_cpa": None,
            "target_roas": None,
            "effective_target_cpa": None,
            "effective_target_cpa_source": None,
            "effective_target_roas": None,
            "effective_target_roas_source": None,
            "optimized_targeting_enabled": None,

            "impressions": impressions,
            "clicks": clicks,
            "cost": cost,
            "conversions": conversions,
            "conversion_value": conversions_value,
            "all_conversions": all_conversions,
            "all_conversion_value": all_conversions_value,

            "search_impression_share": metrics.get("searchImpressionShare", None),
            "search_rank_lost_is": metrics.get("searchRankLostImpressionShare", None),
            "top_impression_percentage": metrics.get("topImpressionPercentage", None),
            "absolute_top_impression_percentage": metrics.get("absoluteTopImpressionPercentage", None),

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

            "status": None,
            "approval_status": None,
            "is_negative": criterion.get("negative", False),

            "cpc_bid": cpc_bid,

            "quality_score": None,
            "expected_ctr": None,
            "ad_relevance": None,
            "landing_page_experience": None,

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
    """Transform search term daily metrics for historical backfill."""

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
            "targeting_status": None,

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
    """Transform ad daily metrics for historical backfill."""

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
            "ad_status": None,
            "ad_strength": None,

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

            # Derived Metrics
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
    if not rows:
        print("No conversion rows to load.")
        return

    conn = psycopg2.connect(os.getenv("DATABASE_URL"))
    cur = conn.cursor()

    query = """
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
    """

    execute_batch(cur, query, rows, page_size=500)

    conn.commit()
    cur.close()
    conn.close()
    print(f"Loaded {len(rows)} rows into conversions table.")

def load_campaigns(rows: list[dict]):
    if not rows:
        print("No campaign rows to load.")
        return

    conn = psycopg2.connect(os.getenv("DATABASE_URL"))

    query = """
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
    """

    try:
        with conn.cursor() as cur:
            execute_batch(cur, query, rows, page_size=500)

        conn.commit()
        print(f"Loaded {len(rows)} rows into campaigns_daily.")

    except Exception:
        conn.rollback()
        raise

    finally:
        conn.close()

def load_ad_group(data: list[dict]):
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

    cur = None
    try:
        cur = conn.cursor()
        execute_batch(cur, query, data, page_size=500)

        conn.commit()
        print(f"Successfully loaded {len(data)} Ad Group records")

    except Exception as e:
        conn.rollback()
        print(f"Error loading Ad Group records: {e}")
        raise

    finally:
        if cur:
            cur.close()
        conn.close()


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

    cur = None
    try:
        cur = conn.cursor()
        execute_batch(cur, query, data, page_size=500)

        conn.commit()
        print(f"Successfully loaded {len(data)} Keyword records")

    except Exception as e:
        conn.rollback()
        print(f"Error loading Keyword records: {e}")
        raise

    finally:
        if cur:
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

        execute_batch(cur, query, data, page_size=500)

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

        execute_batch(cur, query, data, page_size=500)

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
    start = time.perf_counter()

    # 1. generate, in order (each step reads the previous file)
    meta = get_conversion_action_metadata()
    conversions = get_daily_metrics(mode)
    campaigns = get_campaign_daily_metrics(mode)
    ad_groups = get_ad_group_daily_metrics(mode)
    keywords = get_keyword_daily_metrics(mode)
    search_terms = get_search_terms_daily_metrics(mode)
    ads = get_ads_daily_metrics(mode)

    jobs = [
        (load_conversions, transform_conversion_action(meta, conversions)),
        (load_campaigns, transform_campaign_daily_metrics(campaigns)),
        (load_ad_group, transform_ad_group_daily_metrics(ad_groups)),
        (load_keyword, transform_keyword(keywords)),
        (load_search_terms_daily, transform_search_terms_daily_metrics(search_terms)),
        (load_ads_daily, transform_ads_daily_metrics(ads)),
    ]
    print(f"generate + transform: {time.perf_counter() - start:.1f}s")

    def timed(load, rows):
        t = time.perf_counter()
        load(rows)
        print(f"{load.__name__}: {time.perf_counter() - t:.1f}s")

    # 2. load all tables at once, each with its own connection
    with ThreadPoolExecutor(max_workers=6) as pool:
        futures = [pool.submit(timed, load, rows) for load, rows in jobs]
        for f in as_completed(futures):
            f.result()  # raises if that load failed

    print(f"Mock ETL complete in {time.perf_counter() - start:.1f}s")


if __name__ == "__main__":
    run_mock("backfill")