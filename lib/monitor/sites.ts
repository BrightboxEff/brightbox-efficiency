import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fillDays, MAX_DAYS } from "./parse-csv";
import type { Progress, SiteData } from "./types";

interface Row { id: string; name: string; brand: string; kwp: number; self_use_pct: number; import_pence: number; export_pence: number; circuits: string[] }
export interface StoredSite { site: SiteData; progress: Record<string, Progress> }

async function fill(db: SupabaseClient, r: Row, window: number): Promise<StoredSite> {
  const [readings, progress] = await Promise.all([
    db.from("monitor_daily_readings").select("day, kwh").eq("site_id", r.id).order("day", { ascending: false }).limit(window),
    db.from("monitor_fault_progress").select("fault_key, status, note").eq("site_id", r.id),
  ]);
  if (readings.error) throw readings.error;
  if (progress.error) throw progress.error;
  const newest = readings.data[0] ? Date.parse(readings.data[0].day) : 0;
  const recent = readings.data.filter((x) => newest - Date.parse(x.day) < window * 864e5);
  const { days, kwh } = fillDays(new Map(recent.map((x) => [x.day as string, x.kwh as (number | null)[]])), r.circuits.length);
  return {
    site: { id: r.id, name: r.name, brand: r.brand, kwp: Number(r.kwp), selfUsePct: Number(r.self_use_pct), importPence: Number(r.import_pence),
      exportPence: Number(r.export_pence), circuits: r.circuits, days, kwh },
    progress: Object.fromEntries(progress.data.map((p) => [p.fault_key, { status: p.status, note: p.note }])),
  };
}
export async function getSites(db: SupabaseClient): Promise<StoredSite[]> {
  const { data, error } = await db.from("monitor_sites").select("*").order("name");
  if (error) throw error;
  return Promise.all((data as Row[]).map((r) => fill(db, r, MAX_DAYS)));
}
export async function getSite(db: SupabaseClient, id: string): Promise<StoredSite | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await db.from("monitor_sites").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? fill(db, data as Row, MAX_DAYS) : null;
}
