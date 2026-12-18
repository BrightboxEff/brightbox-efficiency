import type { Analysis, Fault, SiteData } from "./types";

const DEAD = 0.1;
const WEAK_DAY = 0.9;
const WEAK_MEAN = 0.85;
const MIN_DEAD_DAYS = 3;
const MIN_WEAK_DAYS = 5;

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const sorted = (a: number[]) => [...a].sort((x, y) => x - y);
const quantile = (a: number[], p: number) => (a.length ? sorted(a)[Math.floor((a.length - 1) * p)] : 0);
const median = (a: number[]) => {
  const s = sorted(a);
  return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : 0;
};

export const valuePerKwh = (s: Pick<SiteData, "selfUsePct" | "importPence" | "exportPence">) =>
  (s.selfUsePct * s.importPence + (100 - s.selfUsePct) * s.exportPence) / 10000;

export function analyse(site: SiteData): Analysis {
  const { kwh, circuits, days } = site;
  const live = (d: number) => kwh[d].some((x) => x !== null);

  const dayRef = kwh.map((r) => quantile(r.filter((x) => x !== null), 0.75));
  const share = circuits.map((_, c) =>
    quantile(kwh.flatMap((r, d) => (r[c] !== null && dayRef[d] > 0 ? [r[c]! / dayRef[d]] : [])), 0.8));
  const usual = median(share.filter((b) => b > 0.05)) || 1;
  const alwaysLow = share.map((b) => b > 0.05 && b < 0.8 * usual);
  const base = share.map((b) => (b > 0.05 ? b : usual));

  const ref = kwh.map((r, d) =>
    median(r.flatMap((x, c) => (x !== null && x > DEAD * base[c] * dayRef[d] ? [x / base[c]] : []))));
  const exp = kwh.map((_, d) => base.map((b) => (live(d) ? b * ref[d] : 0)));
  const actual = kwh.map((r) => sum(r.map((x) => x ?? 0)));

  let last = days.length - 1;
  while (last >= 0 && !live(last)) last--;

  const found: Omit<Fault, "key" | "cost" | "costPerDay">[] = [];

  const silent = days.length - 1 - last;
  if (silent >= 2) {
    found.push({ kind: "offline", title: last < 0 ? "No data received" : "Site has stopped sending data",
      since: days[Math.max(0, last)], days: silent, kwhLost: 0 });
  }

  let z = last;
  while (z >= 0 && live(z) && actual[z] === 0) z--;
  if (last - z >= 2) {
    const good = actual.slice(0, z + 1).filter((x) => x > 0);
    const typical = good.length ? sum(good) / good.length : 0;
    for (let d = z + 1; d <= last; d++) exp[d] = base.map((b) => (typical * b) / sum(base));
    found.push({ kind: "stopped", title: "Whole system has stopped", since: days[z + 1], days: last - z, kwhLost: typical * (last - z) });
  } else {
    const dead = new Map<number, { from: number; days: number; kwhLost: number }>();
    circuits.forEach((name, c) => {
      const run = (threshold: number) => {
        let d = last, n = 0;
        while (d >= 0) {
          const x = kwh[d][c], e = exp[d][c];
          if (x !== null && e > 0) { if (x / e >= threshold) break; n++; }
          d--;
        }
        return { from: d + 1, days: n };
      };
      const totals = (from: number) => {
        let e = 0, a = 0, lost = 0;
        for (let d = from; d <= last; d++) {
          const x = kwh[d][c];
          if (x !== null) { e += exp[d][c]; a += x; lost += Math.max(0, exp[d][c] - x); }
        }
        return { ratio: e ? a / e : 1, lost };
      };
      const off = run(DEAD);
      if (off.days >= MIN_DEAD_DAYS) { dead.set(c, { ...off, kwhLost: totals(off.from).lost }); return; }
      const low = run(WEAK_DAY), t = totals(low.from);
      if (low.days >= MIN_WEAK_DAYS && t.ratio < WEAK_MEAN) {
        found.push({ kind: "weak", name, title: `Circuit ${name} is running at ${Math.round(100 * t.ratio)}%`,
          since: days[low.from], days: low.days, kwhLost: t.lost });
      } else if (alwaysLow[c]) {
        found.push({ kind: "low", name, title: `Circuit ${name} runs lower than the rest`, since: days[0], days: last + 1, kwhLost: 0 });
      }
    });

    const groups = new Map<string, number[]>();
    circuits.forEach((n, c) => {
      const g = n.match(/^(.*\d)[A-Za-z]$/)?.[1];
      if (g) groups.set(g, [...(groups.get(g) ?? []), c]);
    });
    if (groups.size > 1) for (const [g, cs] of groups) {
      if (cs.length < 2 || !cs.every((c) => dead.has(c))) continue;
      const parts = cs.map((c) => dead.get(c)!);
      found.push({ kind: "inverter", name: g, title: `Inverter ${g} has stopped`, since: days[Math.max(...parts.map((p) => p.from))],
        days: Math.min(...parts.map((p) => p.days)), kwhLost: sum(parts.map((p) => p.kwhLost)) });
      cs.forEach((c) => dead.delete(c));
    }
    for (const [c, p] of dead) {
      found.push({ kind: "dead", name: circuits[c], title: `Circuit ${circuits[c]} has stopped`, since: days[p.from], days: p.days, kwhLost: p.kwhLost });
    }
  }

  const rate = valuePerKwh(site);
  const faults = found.map((f): Fault => {
    const cost = f.kwhLost * rate;
    return { ...f, key: [f.kind, f.name ?? "site", f.since].join(":"), cost, costPerDay: f.days ? cost / f.days : 0 };
  }).sort((a, b) => b.costPerDay - a.costPerDay);

  const expected = exp.map(sum), totalExpected = sum(expected), madeKwh = sum(actual);
  const recent = circuits.map((_, c) => {
    let e = 0, a = 0;
    for (let d = Math.max(0, last - 6); d <= last; d++) { const x = kwh[d][c]; if (x !== null) { e += exp[d][c]; a += x; } }
    return e ? Math.round((100 * a) / e) : 0;
  });
  return { faults, actual, expected, madeKwh, pct: totalExpected ? Math.min(100, (100 * madeKwh) / totalExpected) : 0, recent };
}
