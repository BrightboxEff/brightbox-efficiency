/**
 * lib/solarDay.ts
 * Hour-by-hour model of one typical day for the How Solar Works explainer.
 * Illustrative only: a typical 4kWp home, not a site-specific estimate (that's
 * the calculator's job). Tariff rates come from lib/tariff.ts.
 */

import { TARIFF_DEFAULTS } from "./tariff";

export type Season = "summer" | "spring" | "winter";

export const SEASONS: Record<Season, { label: string; sunrise: number; sunset: number; generationKwh: number; useKwh: number }> = {
  summer: { label: "Summer", sunrise: 5, sunset: 21, generationKwh: 16, useKwh: 8 },
  spring: { label: "Spring / autumn", sunrise: 7, sunset: 19, generationKwh: 10, useKwh: 9 },
  winter: { label: "Winter", sunrise: 8, sunset: 16, generationKwh: 3, useKwh: 11 },
};

export const BATTERY_KWH = 5;
const BATTERY_MAX_KW = 2.5;
const BATTERY_EFFICIENCY = 0.9; // applied on charging

// Relative household use per hour (midnight first): morning and evening peaks.
const USE_SHAPE = [3, 2, 2, 2, 2, 3, 5, 8, 7, 5, 4, 4, 5, 4, 4, 4, 6, 9, 11, 10, 9, 7, 5, 4];

export interface Hour {
  solar: number; // all flows are kWh in this hour, i.e. average kW
  use: number;
  charge: number;
  discharge: number;
  imported: number;
  exported: number;
  batteryLevel: number; // kWh stored at the end of the hour
}

export function simulateDay(season: Season, hasBattery: boolean): Hour[] {
  const { sunrise, sunset, generationKwh, useKwh } = SEASONS[season];

  const bell = USE_SHAPE.map((_, h) =>
    h >= sunrise && h < sunset ? Math.sin((Math.PI * (h + 0.5 - sunrise)) / (sunset - sunrise)) : 0
  );
  const bellTotal = bell.reduce((a, b) => a + b, 0);
  const useTotal = USE_SHAPE.reduce((a, b) => a + b, 0);

  let level = 0;
  let day: Hour[] = [];

  // Run a few days so midnight starts with what was left over from yesterday.
  for (let pass = 0; pass < 3; pass++) {
    day = USE_SHAPE.map((weight, h) => {
      const solar = (bell[h] / bellTotal) * generationKwh;
      const use = (weight / useTotal) * useKwh;
      const surplus = Math.max(solar - use, 0);
      const shortfall = Math.max(use - solar, 0);

      const charge = hasBattery
        ? Math.min(surplus, BATTERY_MAX_KW, (BATTERY_KWH - level) / BATTERY_EFFICIENCY)
        : 0;
      const discharge = hasBattery ? Math.min(shortfall, BATTERY_MAX_KW, level) : 0;
      level += charge * BATTERY_EFFICIENCY - discharge;

      return {
        solar,
        use,
        charge,
        discharge,
        imported: shortfall - discharge,
        exported: surplus - charge,
        batteryLevel: level,
      };
    });
  }

  return day;
}

export function summariseDay(day: Hour[]) {
  const sum = (key: keyof Hour) => day.reduce((total, hour) => total + hour[key], 0);
  const imported = sum("imported");
  const exported = sum("exported");
  const unit = TARIFF_DEFAULTS.unitRatePencePerKwh / 100;
  const seg = TARIFF_DEFAULTS.segRatePencePerKwh / 100;

  // Standing charge is the same with or without solar, so it's left out.
  const costWithoutSolar = sum("use") * unit;
  const costWithSolar = imported * unit - exported * seg;

  return {
    generated: sum("solar"),
    used: sum("use"),
    imported,
    exported,
    savingGbp: costWithoutSolar - costWithSolar,
  };
}
