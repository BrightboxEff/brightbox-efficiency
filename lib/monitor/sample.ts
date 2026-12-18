import type { SiteData } from "./types";

function random(seed: number) {
  let a = seed;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const SUN = [182,143,254,126,228,191,123,222,118,206,126,130,204,292,138,159,249,319,237,198,325,120,299,174,142,136,178,290,150,238];
const DAYS = SUN.map((_, i) => `2026-06-${String(i + 1).padStart(2, "0")}`);
type Effect = (day: number, circuit: number) => number | null;
const SITES: [id: string, name: string, brand: string, kwp: number, inverters: number, strings: number, effect?: Effect][] = [
  ["millbrook", "Millbrook Joinery", "SolarEdge", 50, 2, 4, (d, c) => (d >= 10 && c === 6 ? 0 : 1)],
  ["weaver", "Weaver Cold Storage", "Huawei", 120, 4, 4, (d, c) => (d >= 18 && c >= 4 && c < 8 ? 0 : 1)],
  ["oakfield", "Oakfield Day Nursery", "Solis", 30, 1, 4, (d, c) => (d >= 12 && c === 3 ? 0.68 : 1)],
  ["bridge", "Bridge Street Gym", "Fronius", 40, 2, 3, (d) => (d >= 24 ? null : 1)],
  ["dale", "Dale Packaging", "SMA", 100, 4, 3],
  ["hollins", "Hollins Garden Centre", "SolarEdge", 75, 3, 4],
  ["tanyard", "Tanyard Brewery", "Solis", 45, 2, 3],
  ["crossroads", "Crossroads Motor Repairs", "Fronius", 25, 1, 4],
  ["fernbank", "Fernbank Care Home", "Huawei", 60, 2, 5],
  ["kiln", "Kiln Lane Bakery", "SMA", 35, 1, 5],
];
export const SAMPLE_SITES: SiteData[] = SITES.map(([id, name, brand, kwp, inverters, strings, effect], k) => {
  const r = random(k * 97 + 5), circuits: string[] = [];
  for (let i = 1; i <= inverters; i++) for (let c = 0; c < strings; c++) circuits.push(i + "ABCDE"[c]);
  const kwh = SUN.map((x, d) => {
    const share = ((x / 50) * kwp / circuits.length) * (k ? 0.94 + r() * 0.12 : 1);
    return circuits.map((_, c) => { const m = effect ? effect(d, c) : 1; return m === null ? null : +(share * m * (0.985 + r() * 0.03)).toFixed(1); });
  });
  return { id, name, brand, kwp, selfUsePct: 70, importPence: 24, exportPence: 12, circuits, days: DAYS, kwh };
});
