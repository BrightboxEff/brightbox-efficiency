export interface Parsed { circuits: string[]; days: string[]; kwh: (number | null)[][] }
export class CsvError extends Error {}

export const MAX_DAYS = 92;
export const MAX_CIRCUITS = 48;

function readDate(cell: string): string | null {
  const iso = cell.match(/^(\d{4})-(\d\d?)-(\d\d?)/), uk = cell.match(/^(\d\d?)[/.-](\d\d?)[/.-](\d{4})/);
  const p = iso ? [iso[1], iso[2], iso[3]] : uk ? [uk[3], uk[2], uk[1]] : null;
  if (!p) return null;
  const day = `${p[0]}-${p[1].padStart(2, "0")}-${p[2].padStart(2, "0")}`, t = new Date(`${day}T00:00Z`);
  return !isNaN(+t) && t.toISOString().slice(0, 10) === day ? day : null;
}

export function parseCsv(text: string): Parsed {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 8) throw new CsvError("Add at least 7 days of data under the heading row.");
  const sep = ["\t", ";", ","].find((c) => lines[0].includes(c));
  if (!sep) throw new CsvError("The first row needs headings: Date, then one per circuit.");
  const cut = (l: string) => l.split(sep).map((x) => x.trim().replace(/^"|"$/g, ""));
  const head = cut(lines[0]);
  const cols = head.map((_, i) => i).filter((i) => i > 0 && head[i] && !/total/i.test(head[i]));
  const circuits = cols.map((i) => head[i].slice(0, 40));
  if (cols.length < 2) throw new CsvError("There must be at least two circuits, because faults are found by comparing them.");
  if (cols.length > MAX_CIRCUITS) throw new CsvError(`Use up to ${MAX_CIRCUITS} circuits for one site.`);
  if (new Set(circuits).size !== circuits.length) throw new CsvError("Two circuits have the same name. Give each its own heading.");

  const byDay = new Map<string, (number | null)[]>();
  lines.slice(1).forEach((line, n) => {
    const cells = cut(line), row = n + 2, day = readDate(cells[0]);
    if (!day) throw new CsvError(`Row ${row}: can't read the date "${cells[0].slice(0, 30)}". Use 2026-06-30 or 30/06/2026.`);
    if (byDay.has(day)) throw new CsvError(`Row ${row}: ${cells[0]} appears twice. Use one row per day, with daily kWh.`);
    byDay.set(day, cols.map((i) => {
      const cell = cells[i] ?? "";
      if (cell === "") return null;
      const v = Number(cell);
      if (!Number.isFinite(v) || v < 0) throw new CsvError(`Row ${row}: "${cell.slice(0, 30)}" isn't a valid number of kWh.`);
      return v;
    }));
  });
  const { days, kwh } = fillDays(byDay, circuits.length);
  if (days.length > MAX_DAYS) throw new CsvError(`Load up to ${MAX_DAYS} days at a time.`);
  return { circuits, days, kwh };
}

export function fillDays(byDay: Map<string, (number | null)[]>, circuits: number) {
  const keys = [...byDay.keys()].sort(), days: string[] = [];
  if (keys.length) for (let t = Date.parse(keys[0]); t <= Date.parse(keys.at(-1)!); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));
  return { days, kwh: days.map((d) => byDay.get(d) ?? Array<number | null>(circuits).fill(null)) };
}
