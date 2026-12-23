/**
 * lib/solarFallback.ts
 * Rough UK generation figures for when PVGIS can't be reached. These are
 * approximate typical values by latitude, not site data, and anything built
 * from them must be labelled as an estimate.
 */

// Share of a year's generation in each month, Jan -> Dec (sums to 1).
const MONTH_SHARE = [0.03, 0.048, 0.083, 0.115, 0.132, 0.132, 0.13, 0.115, 0.093, 0.064, 0.035, 0.023];

// kWh per kWp per year, south-facing at 35 degrees with 14% losses.
function yieldForLatitude(latitude: number) {
  if (latitude < 52) return 1030;
  if (latitude < 53.5) return 950;
  if (latitude < 55.5) return 900;
  return 850;
}

export function estimateSolarGeneration(
  latitude: number,
  systemSizeKwp: number,
  tiltDegrees: number,
  azimuthDegrees: number,
  systemLossPercent: number
) {
  const turn = Math.min(Math.abs(azimuthDegrees), 180);
  const facingPenalty = turn <= 90 ? (0.18 * turn) / 90 : 0.18 + (0.22 * (turn - 90)) / 90;
  // A flatter roof makes its direction matter less.
  const pitch = Math.min(Math.max(tiltDegrees, 0), 90) / 35;
  const tiltPenalty = 0.13 * Math.min(Math.abs(1 - pitch), 1);
  const factor = (1 - facingPenalty * Math.min(pitch, 1)) * (1 - tiltPenalty);

  const annual =
    yieldForLatitude(latitude) * systemSizeKwp * factor * ((100 - systemLossPercent) / 86);

  return {
    annualGenerationKwh: annual,
    monthlyGenerationKwh: MONTH_SHARE.map((share) => annual * share),
  };
}
