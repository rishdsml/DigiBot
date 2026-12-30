/**
 * Dashboard mock data, copied verbatim from "API Contract — Dashboard" (SISTER DOC.pdf).
 * Shapes are identical to the real endpoints, so swapping in the backend later means changing
 * only `src/lib/dashboard-api.ts`, never the components.
 *
 * The contract gives one sample response per endpoint, not one per date range. Every range
 * therefore returns the same sample; the UI says so (see DashboardHeader).
 */

export const MOCK_PRIMARY_KPIS = { spend: 14320.0, conversions: 27.0, clicks: 389, impressions: 5240 };

export const MOCK_SECONDARY_KPIS = { ctr: 7.42, cpc: 36.81, cpa: 530.37 };

type Row = { date: string; spend: number; conversions: number; clicks: number; impressions: number; cpa: number; cpc: number; ctr: number };
const row = (date: string, spend: number, conversions: number, clicks: number, impressions: number, cpa: number, cpc: number, ctr: number): Row => ({
  date, spend, conversions, clicks, impressions, cpa, cpc, ctr,
});

export const MOCK_CAMPAIGN_TRENDS = {
  trends: {
    Aggregate: {
      period_total: { spend: 14320.0, conversions: 27.0, clicks: 389, impressions: 5240, cpa: 530.37, cpc: 36.81, ctr: 7.42 },
      daily: [
        row("2026-12-07", 1980.0, 4.0, 54, 731, 495.0, 36.66, 7.38),
        row("2026-12-08", 2140.0, 4.0, 58, 790, 535.0, 36.89, 7.34),
        row("2026-12-09", 1870.0, 3.0, 51, 683, 623.33, 36.66, 7.46),
        row("2026-12-10", 2210.0, 4.0, 60, 801, 552.5, 36.83, 7.49),
        row("2026-12-11", 2060.0, 4.0, 56, 754, 515.0, 36.78, 7.42),
        row("2026-12-12", 1930.0, 4.0, 52, 701, 482.5, 37.11, 7.41),
        row("2026-12-13", 2130.0, 4.0, 58, 780, 532.5, 36.72, 7.43),
      ],
    },
    "Diwali Sale Campaign": {
      period_total: { spend: 8190.0, conversions: 16.0, clicks: 223, impressions: 2990, cpa: 511.87, cpc: 36.73, ctr: 7.45 },
      daily: [
        row("2026-12-07", 1130.0, 2.0, 31, 414, 565.0, 36.45, 7.48),
        row("2026-12-08", 1240.0, 3.0, 33, 445, 413.33, 37.57, 7.41),
        row("2026-12-09", 1060.0, 2.0, 29, 390, 530.0, 36.55, 7.43),
        row("2026-12-10", 1270.0, 2.0, 34, 455, 635.0, 37.35, 7.47),
        row("2026-12-11", 1190.0, 3.0, 32, 431, 396.66, 37.18, 7.42),
        row("2026-12-12", 1110.0, 2.0, 30, 402, 555.0, 37.0, 7.46),
        row("2026-12-13", 1190.0, 2.0, 34, 453, 595.0, 35.0, 7.5),
      ],
    },
    "Festive Offers Campaign": {
      period_total: { spend: 6130.0, conversions: 11.0, clicks: 166, impressions: 2250, cpa: 557.27, cpc: 36.93, ctr: 7.37 },
      daily: [
        row("2026-12-07", 850.0, 2.0, 23, 317, 425.0, 36.95, 7.25),
        row("2026-12-08", 900.0, 1.0, 25, 345, 900.0, 36.0, 7.24),
        row("2026-12-09", 810.0, 1.0, 22, 293, 810.0, 36.81, 7.5),
        row("2026-12-10", 940.0, 2.0, 26, 346, 470.0, 36.15, 7.51),
        row("2026-12-11", 870.0, 1.0, 24, 323, 870.0, 36.25, 7.42),
        row("2026-12-12", 820.0, 2.0, 22, 299, 410.0, 37.27, 7.35),
        row("2026-12-13", 940.0, 2.0, 24, 327, 470.0, 39.16, 7.33),
      ],
    },
  },
};

export const MOCK_SPEND_ANALYSIS = {
  insights: [
    "**Winning Campaign:** Diwali Sale Campaign generated the highest conversion volume with 16 conversions. It spent ₹8,190.00, with a CPA of ₹511.87 and CPC of ₹36.73. Its CPA is below the campaign average of ₹530.37, while its CPC is below the campaign average of ₹36.81. Given its leading conversion volume, this campaign may be a candidate for scaling. However, any budget increase should be evaluated against its CPA and overall cost efficiency to ensure additional spend can generate conversions without compromising returns.",
    "**Underperforming Campaign:** Festive Offers Campaign generated the lowest conversion volume, with 11 conversions despite spending ₹6,130.00. Its CPA is 5.1% higher than the campaign average, while its CPC is 0.3% higher. This campaign warrants closer scrutiny before additional budget is allocated. Consider reviewing its targeting, bidding strategy, and conversion performance to identify opportunities to improve efficiency.",
    "**Winning Ad:** Diwali Special Discount — Book Now is the leading conversion-generating ad, delivering 10 conversions from 142 clicks and 1,910 impressions. It consumed ₹5,240.00 in spend, with a CPA of ₹524.00 and CPC of ₹36.90. Its conversion volume makes it a strong creative candidate. Consider examining its messaging and creative attributes for patterns that could inform new ad variations and future testing.",
    "**Underperforming Ad:** Festival Combo Deal — Limited Time is showing the weakest conversion contribution among the ads, generating only 4 conversions against ₹2,180.00 in spend. Its CPA is 23.4% higher than the average ad CPA of ₹524.00. This creative deserves a performance review. Examine its messaging, relevance and landing-page alignment to determine whether it should be refreshed, tested with new variations, or have its budget reduced.",
    "**Money Bleeding:** Festive Offers Campaign has the highest CPA at ₹557.27, indicating that it is the least cost-efficient campaign in the account. Review its budget allocation and campaign performance to identify opportunities to reduce acquisition costs.",
  ],
};

export const MOCK_SPEND_EFFICIENCY = {
  recommendations: [
    {
      category: "SPEND_EFFICIENCY",
      summary: {
        title: "Festive Offers Campaign",
        finding: "Festive Offers Campaign has the highest CPA in the account at ₹557.27, 5.1% above the account average.",
        evidence: { spend: 6130.0, conversions: 11.0, cpa: 557.27, account_cpa: 530.37 },
        action: "Review campaign performance and keyword-level costs to identify opportunities to improve acquisition efficiency.",
      },
      detail: {
        finding: "Festive Offers Campaign has the highest campaign-level CPA among campaigns with conversions during the selected period.",
        evidence: [
          { metric: "Campaign CPA", value: 557.27, comparison: 530.37, comparison_label: "Account average CPA", deviation_percentage: 5.1 },
          { metric: "Campaign Spend", value: 6130.0, comparison: 14320.0, comparison_label: "Account spend", share_percentage: 42.8 },
          { metric: "Conversions", value: 11.0, comparison: 27.0, comparison_label: "Account conversions", share_percentage: 40.7 },
          { metric: "Clicks", value: 166 },
          { metric: "Impressions", value: 2250 },
          { metric: "CTR", value: 7.37 },
          { metric: "CPC", value: 36.93 },
        ],
        investigation: [
          "Review keyword-level spend and conversion performance.",
          "Identify search terms consuming spend without generating conversions.",
          "Examine ad group performance to locate areas contributing to elevated CPA.",
          "Review bidding strategy and targeting settings.",
        ],
        recommended_actions: [
          "Investigate high-cost keywords and search terms.",
          "Evaluate whether budget allocation can be improved.",
          "Review bidding and targeting settings before making adjustments.",
        ],
      },
    },
  ],
};

export const MOCK_SCALE_BEST_AD = {
  recommendations: [
    {
      category: "SCALE_BEST_AD",
      summary: {
        title: "Diwali Special Discount — Book Now",
        finding: "Diwali Special Discount — Book Now generated the highest conversion volume among ads, with 10 conversions during the selected period.",
        evidence: { campaign: "Diwali Sale Campaign", ad_type: "RESPONSIVE_SEARCH_AD", ad_strength: "EXCELLENT", spend: 5240.0, conversions: 10.0, cpa: 524.0, roas: null },
        action: "Review the ad's performance and its campaign's budget headroom before considering further investment.",
      },
      detail: {
        finding: "Diwali Special Discount — Book Now generated the highest conversion volume among ads during the selected period.",
        evidence: [
          { metric: "Conversions", value: 10.0, comparison: 27.0, comparison_label: "Account conversions", share_percentage: 37.0 },
          { metric: "Ad Spend", value: 5240.0, comparison: 14320.0, comparison_label: "Account spend", share_percentage: 36.5 },
          { metric: "Ad CPA", value: 524.0, comparison: 530.37, comparison_label: "Account average CPA" },
          { metric: "Ad ROAS", value: null, comparison: null, comparison_label: "Account ROAS" },
          { metric: "Conversion Value", value: 0.0 },
          { metric: "CTR", value: 7.43 },
          { metric: "CPC", value: 36.9 },
          { metric: "Ad Strength", value: "EXCELLENT" },
        ],
        investigation: [
          "Review the ad's daily conversion and spend trends.",
          "Examine its headlines, descriptions and creative assets.",
          "Compare its performance with other ads in the same campaign.",
          "Review the campaign's budget utilisation and CPA stability.",
        ],
        recommended_actions: [
          "Evaluate whether the campaign has sufficient budget headroom.",
          "Identify the creative elements contributing to the ad's performance.",
          "Consider testing variations while retaining the existing ad.",
          "Monitor campaign-level CPA and ROAS before increasing spend.",
        ],
      },
    },
  ],
};

export const MOCK_ZERO_CONVERSION_SPEND = {
  recommendations: [
    {
      category: "ZERO_CONVERSION_SPEND",
      summary: {
        title: "Zero-Conversion Spend Alert",
        finding: "₹1,840.00 spent across 3 keywords, generating 241 clicks but zero recorded conversions.",
        evidence: {
          flagged_keywords: 3,
          total_spend: 1840.0,
          total_clicks: 241,
          total_impressions: 3290,
          recorded_conversions: 0,
          account_spend: 14320.0,
          account_conversions: 27.0,
          spend_share_percentage: 12.8,
        },
        action: "Investigate search-term relevance, keyword intent, landing-page experience and conversion tracking. Review these keywords before continuing to allocate spend.",
      },
      detail: {
        finding: "3 keywords each generated at least 30 clicks but recorded zero conversions during the selected period.",
        evidence: [
          { criterion_id: 1001, keyword: "festive discount offer", campaign_id: 201, ad_group_id: 301, match_type: "BROAD", spend: 820.0, clicks: 108, impressions: 1470, conversions: 0, cpc: 7.59, ctr: 7.34 },
          { criterion_id: 1002, keyword: "diwali sale near me", campaign_id: 201, ad_group_id: 302, match_type: "PHRASE", spend: 630.0, clicks: 83, impressions: 1130, conversions: 0, cpc: 7.59, ctr: 7.34 },
          { criterion_id: 1003, keyword: "best festive deals", campaign_id: 202, ad_group_id: 303, match_type: "BROAD", spend: 390.0, clicks: 50, impressions: 690, conversions: 0, cpc: 7.8, ctr: 7.24 },
        ],
        investigation: [
          "Review the actual search terms triggering these keywords.",
          "Check whether search intent matches the advertised service.",
          "Inspect landing-page relevance and user experience.",
          "Validate conversion tracking to ensure conversions are being recorded.",
          "Review keyword match types and targeting settings.",
        ],
        recommended_actions: [
          "Prioritise investigation of keywords with the highest spend.",
          "Add irrelevant search terms as negative keywords where appropriate.",
          "Refine match types and targeting where search intent is too broad.",
          "Review landing pages and conversion tracking.",
          "Consider reducing or pausing spend only after validating the findings.",
        ],
      },
    },
  ],
};
