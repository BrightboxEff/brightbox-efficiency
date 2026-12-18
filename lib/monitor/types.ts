export interface SiteData {
  id: string;
  name: string;
  brand: string;
  kwp: number;
  selfUsePct: number;
  importPence: number;
  exportPence: number;
  circuits: string[];
  days: string[];
  kwh: (number | null)[][];
}
export type FaultKind = "offline" | "stopped" | "inverter" | "dead" | "weak" | "low";
export interface Fault {
  key: string;
  kind: FaultKind;
  title: string;
  name?: string;
  since: string;
  days: number;
  kwhLost: number;
  cost: number;
  costPerDay: number;
}
export interface Analysis {
  faults: Fault[];
  actual: number[];
  expected: number[];
  madeKwh: number;
  pct: number;
  recent: number[];
}
export type Status = "new" | "told" | "fixed";
export interface Progress { status: Status; note: string }
