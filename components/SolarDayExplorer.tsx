"use client";

import { useEffect, useState } from "react";
import { BRAND } from "@/lib/brand";
import { TARIFF_DEFAULTS } from "@/lib/tariff";
import { BATTERY_KWH, SEASONS, Season, simulateDay, summariseDay, Hour } from "@/lib/solarDay";

const { mossGreen: MOSS, warmGold: GOLD, charcoal: CHARCOAL, borderMuted: MUTED } = BRAND.colors;
const PLAY_STEP_MS = 800;
const ACTIVE_KW = 0.05; // flows smaller than this aren't drawn

const clock = (h: number) => `${String(h).padStart(2, "0")}:00`;
const money = (gbp: number) => `${gbp < 0 ? "-" : ""}£${Math.abs(gbp).toFixed(2)}`;

function caption(h: Hour, hour: number) {
  const parts: string[] = [];
  if (h.solar < ACTIVE_KW) parts.push("The panels aren't generating.");
  else if (h.solar >= h.use) parts.push("The panels are covering everything the home is using.");
  else parts.push("The panels are covering part of what the home is using.");

  if (h.charge >= ACTIVE_KW) parts.push("Spare power is charging the battery.");
  if (h.discharge >= ACTIVE_KW) parts.push("The battery is supplying stored power.");
  if (h.exported >= ACTIVE_KW) parts.push("Surplus is being sold to the grid.");
  if (h.imported >= ACTIVE_KW) parts.push("The rest is being bought from the grid.");
  return `${clock(hour)} — ${parts.join(" ")}`;
}

function Wire({ d, kw, color, reverse }: { d: string; kw: number; color: string; reverse?: boolean }) {
  const on = kw >= ACTIVE_KW;
  return (
    <path
      d={d}
      fill="none"
      stroke={on ? color : MUTED}
      strokeWidth={on ? 4 : 2}
      strokeLinecap="round"
      className={on ? "flow-wire" : undefined}
      style={reverse ? { animationDirection: "reverse" } : undefined}
    />
  );
}

function Node({ x, y, title, value }: { x: number; y: number; title: string; value: string }) {
  return (
    <g>
      <rect x={x} y={y} width={110} height={56} rx={8} fill="white" stroke={CHARCOAL} strokeWidth={1.5} />
      <text x={x + 55} y={y + 23} textAnchor="middle" fontSize={14} fontWeight={600} fill={CHARCOAL}>
        {title}
      </text>
      <text x={x + 55} y={y + 43} textAnchor="middle" fontSize={13} fill={CHARCOAL}>
        {value}
      </text>
    </g>
  );
}

function Toggle({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`rounded-md border px-3 py-1.5 text-sm font-medium transition ${
        pressed ? "border-moss bg-moss text-cream" : "border-border-muted bg-white text-charcoal/70 hover:border-moss"
      }`}
    >
      {children}
    </button>
  );
}

export default function SolarDayExplorer() {
  const [season, setSeason] = useState<Season>("summer");
  const [hasBattery, setHasBattery] = useState(true);
  const [hour, setHour] = useState(13);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setHour((h) => (h + 1) % 24), PLAY_STEP_MS);
    return () => clearInterval(id);
  }, [playing]);

  const day = simulateDay(season, hasBattery);
  const now = day[hour];
  const totals = summariseDay(day);
  const otherSaving = summariseDay(simulateDay(season, !hasBattery)).savingGbp;
  const batteryGain = hasBattery ? totals.savingGbp - otherSaving : otherSaving - totals.savingGbp;

  const { sunrise, sunset } = SEASONS[season];
  const isDay = hour >= sunrise && hour < sunset;
  const kw = (v: number) => `${v.toFixed(1)} kW`;

  const peak = Math.max(...day.map((h) => Math.max(h.solar, h.use)));
  const line = (key: "solar" | "use") =>
    day.map((h, i) => `${i * 25 + 12.5},${110 - (h[key] / peak) * 100}`).join(" ");

  return (
    <div className="rounded-lg border border-border-muted bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(SEASONS) as Season[]).map((s) => (
          <Toggle key={s} pressed={season === s} onClick={() => setSeason(s)}>
            {SEASONS[s].label}
          </Toggle>
        ))}
        <span className="mx-1 hidden h-6 w-px bg-border-muted sm:block" />
        <Toggle pressed={hasBattery} onClick={() => setHasBattery((v) => !v)}>
          {hasBattery ? `Battery on (${BATTERY_KWH} kWh)` : "Battery off"}
        </Toggle>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => setPlaying((v) => !v)}
          className="w-20 shrink-0 rounded-md bg-gold px-3 py-1.5 text-sm font-medium text-charcoal hover:bg-gold/90"
        >
          {playing ? "Pause" : "Play"}
        </button>
        <input
          type="range"
          min={0}
          max={23}
          value={hour}
          aria-label="Time of day"
          aria-valuetext={clock(hour)}
          onChange={(e) => {
            setPlaying(false);
            setHour(Number(e.target.value));
          }}
          className="w-full accent-moss"
        />
        <span className="w-12 shrink-0 text-right text-sm font-semibold tabular-nums text-charcoal">{clock(hour)}</span>
      </div>

      <svg viewBox="0 0 400 300" className="mx-auto mt-4 w-full max-w-lg" role="img" aria-label={caption(now, hour)}>
        <Wire d="M 200 66 L 200 125" kw={now.solar} color={GOLD} />
        <Wire d="M 145 150 L 65 150 L 65 216" kw={now.charge || now.discharge} color={MOSS} reverse={now.discharge > 0} />
        <Wire d="M 255 150 L 335 150 L 335 216" kw={now.exported || now.imported} color={now.imported > 0 ? CHARCOAL : GOLD} reverse={now.imported > 0} />
        <Wire d="M 200 181 L 200 216" kw={now.use} color={MOSS} />

        {isDay ? (
          <circle cx={70} cy={38} r={20} fill={GOLD} />
        ) : (
          <path d="M 78 20 a 20 20 0 1 0 10 32 a 16 16 0 0 1 -10 -32 Z" fill={CHARCOAL} />
        )}

        <Node x={145} y={10} title="Solar panels" value={kw(now.solar)} />
        <Node x={145} y={125} title="Inverter" value="DC → AC" />
        <Node x={145} y={216} title="Your home" value={`using ${kw(now.use)}`} />
        <g opacity={hasBattery ? 1 : 0.35}>
          <Node x={10} y={216} title="Battery" value={hasBattery ? `${Math.round((now.batteryLevel / BATTERY_KWH) * 100)}% full` : "not fitted"} />
          <rect x={20} y={280} width={90} height={8} rx={4} fill={MUTED} />
          <rect x={20} y={280} width={(now.batteryLevel / BATTERY_KWH) * 90} height={8} rx={4} fill={MOSS} />
        </g>
        <Node
          x={280}
          y={216}
          title="The grid"
          value={now.imported >= ACTIVE_KW ? `buying ${kw(now.imported)}` : now.exported >= ACTIVE_KW ? `selling ${kw(now.exported)}` : "idle"}
        />
      </svg>

      <p className="mt-2 min-h-[4rem] text-center text-sm text-charcoal/80 sm:min-h-[2.5rem]">{caption(now, hour)}</p>

      <svg viewBox="0 0 600 115" className="mt-2 w-full" aria-hidden="true">
        <rect x={hour * 25} y={0} width={25} height={112} fill={MUTED} opacity={0.6} />
        <line x1={0} y1={111} x2={600} y2={111} stroke={MUTED} />
        <polyline points={line("solar")} fill="none" stroke={GOLD} strokeWidth={3} strokeLinejoin="round" />
        <polyline points={line("use")} fill="none" stroke={MOSS} strokeWidth={3} strokeLinejoin="round" />
      </svg>
      <div className="flex justify-between text-xs text-charcoal/50">
        <span>00:00</span>
        <span>
          <span className="font-semibold text-gold">Solar made</span> · <span className="font-semibold text-moss">Home use</span>
        </span>
        <span>23:00</span>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
        {[
          ["Generated", `${totals.generated.toFixed(1)} kWh`],
          ["Bought from grid", `${totals.imported.toFixed(1)} kWh`],
          ["Sold to grid", `${totals.exported.toFixed(1)} kWh`],
          ["Better off today", money(totals.savingGbp)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-md bg-cream p-3">
            <dt className="text-xs text-charcoal/60">{label}</dt>
            <dd className="text-lg font-semibold text-moss">{value}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-3 text-center text-sm text-charcoal/80">
        On this day a {BATTERY_KWH} kWh battery {hasBattery ? "adds" : "would add"} <strong>{money(batteryGain)}</strong>.
      </p>
      <p className="mt-3 text-xs text-charcoal/50">
        Illustration for a typical home with 4 kWp of panels on an average day for the season, buying at{" "}
        {TARIFF_DEFAULTS.unitRatePencePerKwh}p and selling at {TARIFF_DEFAULTS.segRatePencePerKwh}p per kWh, on a flat
        tariff. Real days vary with weather and habits, and the calculator uses its own yearly assumptions.
      </p>
    </div>
  );
}
