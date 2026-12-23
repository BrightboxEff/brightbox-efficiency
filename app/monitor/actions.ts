"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { CsvError, parseCsv, type Parsed } from "@/lib/monitor/parse-csv";
import { createClient } from "@/lib/supabase/server";
import type { Status } from "@/lib/monitor/types";

export interface FormState { error?: string; done?: string }
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

async function requireUser() {
  const db = await createClient();
  const { data } = await db.auth.getUser();
  if (!data.user) redirect("/login");
  return db;
}

async function readCsv(f: FormData): Promise<Parsed> {
  const file = f.get("file");
  if (file instanceof File && file.size) {
    if (file.size > 1e6) throw new CsvError("That file is over 1 MB. Export daily totals rather than 5-minute readings.");
    return parseCsv(await file.text());
  }
  return parseCsv(text(f, "csv"));
}
const toRows = (p: Parsed) => p.days.map((day, i) => ({ day, kwh: p.kwh[i] })).filter((r) => r.kwh.some((x) => x !== null));

export async function createSite(_: FormState, f: FormData): Promise<FormState> {
  const db = await requireUser();
  let id: string;
  try {
    const name = text(f, "name");
    if (!name || name.length > 80) throw new CsvError("Enter a site name of up to 80 characters.");
    const number = (key: string, label: string, min: number, max: number) => {
      const raw = text(f, key), n = Number(raw);
      if (raw === "" || !Number.isFinite(n) || n < min || n > max) throw new CsvError(`Check the ${label}.`);
      return n;
    };
    const site = { name, brand: text(f, "brand").slice(0, 40) || "Brand not given", kwp: number("kwp", "system size", 0.1, 1e5),
      self_use_pct: number("self", "percentage used on site", 0, 100), import_pence: number("imp", "price paid for power", 0, 200),
      export_pence: number("exp", "export price", 0, 200) };
    const p = await readCsv(f);
    const { data, error } = await db.rpc("create_monitor_site", { site: { ...site, circuits: p.circuits }, readings: toRows(p) });
    if (error) throw error;
    id = data;
  } catch (e) { return problem(e); }
  revalidatePath("/monitor");
  redirect(`/monitor/${id}`);
}

export async function addReadings(siteId: string, _: FormState, f: FormData): Promise<FormState> {
  const db = await requireUser();
  try {
    const p = await readCsv(f);
    const { data: site, error } = await db.from("monitor_sites").select("circuits").eq("id", siteId).single();
    if (error) throw error;
    if (p.circuits.join("\n") !== site.circuits.join("\n")) throw new CsvError(`The headings must match this site's circuits, in order: ${site.circuits.join(", ")}.`);
    const rows = toRows(p).map((r) => ({ ...r, site_id: siteId }));
    const saved = await db.from("monitor_daily_readings").upsert(rows);
    if (saved.error) throw saved.error;
    revalidatePath("/monitor", "layout");
    return { done: `Saved ${rows.length} days of data.` };
  } catch (e) { return problem(e); }
}

export async function saveProgress(siteId: string, faultKey: string, status: Status, note: string): Promise<{ ok: boolean }> {
  const db = await requireUser();
  if (!["new", "told", "fixed"].includes(status)) return { ok: false };
  const { error } = await db.from("monitor_fault_progress").upsert({ site_id: siteId, fault_key: faultKey, status, note: String(note).slice(0, 400), updated_at: new Date().toISOString() });
  if (error) { console.error("saveProgress", error.message); return { ok: false }; }
  revalidatePath("/monitor", "layout");
  return { ok: true };
}

export async function deleteSite(siteId: string): Promise<{ ok: boolean }> {
  const db = await requireUser();
  const { error } = await db.from("monitor_sites").delete().eq("id", siteId);
  if (error) { console.error("deleteSite", error.message); return { ok: false }; }
  revalidatePath("/monitor");
  redirect("/monitor");
}

function problem(e: unknown): FormState {
  if (e instanceof CsvError) return { error: e.message };
  console.error("import", e);
  return { error: "That could not be saved. Try again in a moment." };
}
