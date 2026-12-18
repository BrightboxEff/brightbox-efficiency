/**
 * lib/pricing.ts
 * Single source of truth for the app's pricing. Consultancy services
 * (survey, tutoring, maintenance) are quoted individually — no fixed
 * prices. The solar monitor is priced by system size (kWp).
 */

export type SurveyTierKey = "under_20k" | "50k_150k" | "heavy_industrial";

export interface SurveyTier {
  key: SurveyTierKey;
  name: string;
  description: string;
}

export const SURVEY_TIERS: Record<SurveyTierKey, SurveyTier> = {
  under_20k: {
    key: "under_20k",
    name: "Kickstarter",
    description: "1-page efficiency scorecard covering 3 zero-cost wins, plus a 30-minute review call.",
  },
  "50k_150k": {
    key: "50k_150k",
    name: "Enterprise Blueprint",
    description:
      "A custom 3-page efficiency strategy report, HH meter data review, and a 30-minute strategic review call. Scoped individually per site.",
  },
  heavy_industrial: {
    key: "heavy_industrial",
    name: "Global Deep Dive",
    description:
      "An in-person half-day site visit with a full structural payback strategy for heavy industrial or high-volume sites. Scoped individually per site.",
  },
};

export type MonitorTierKey = "small" | "medium" | "large" | "portfolio";

export interface MonitorTier {
  key: MonitorTierKey;
  label: string;
  maxKwp: number | null;
  monthlyGbp: number | null;
}

export const MONITOR_TIERS: MonitorTier[] = [
  { key: "small", label: "Up to 50 kWp", maxKwp: 50, monthlyGbp: 19 },
  { key: "medium", label: "50–150 kWp", maxKwp: 150, monthlyGbp: 39 },
  { key: "large", label: "150–500 kWp", maxKwp: 500, monthlyGbp: 79 },
  { key: "portfolio", label: "500+ kWp", maxKwp: null, monthlyGbp: null },
];

export function monitorTierForKwp(kwp: number): MonitorTier {
  return MONITOR_TIERS.find((t) => t.maxKwp !== null && kwp <= t.maxKwp) ?? MONITOR_TIERS[MONITOR_TIERS.length - 1];
}

export const MONITOR_STRIPE_PRICE_ID = process.env.MONITOR_STRIPE_PRICE_ID;
