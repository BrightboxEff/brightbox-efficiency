import Link from "next/link";
import { dayMonth, units } from "@/lib/monitor/format";
import type { Analysis, SiteData } from "@/lib/monitor/types";

export function MonitorBanner({
  title,
  sub,
  figures = [],
}: {
  title: string;
  sub?: string;
  figures?: [string, string][];
}) {
  return (
    <div className="rounded-lg bg-moss px-6 py-6 text-cream">
      <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
      {sub && <p className="mt-2 text-sm text-cream/80">{sub}</p>}
      {figures.length > 0 && (
        <div className="mt-5 grid grid-cols-3 gap-4">
          {figures.map(([n, t]) => (
            <div key={t} className="border-t-2 border-gold pt-2 text-sm leading-snug">
              <strong className="block text-xl font-bold sm:text-2xl">{n}</strong>
              {t}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function Key() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-charcoal/60">
      <span className="flex items-center gap-1.5">
        <span className="inline-block h-3 w-3 bg-moss" />
        Produced
      </span>
      <span className="flex items-center gap-1.5">
        <span className="inline-block h-3 w-3 bg-gold" />
        Lost
      </span>
    </div>
  );
}

export function Bars({
  site,
  a,
  big,
}: {
  site: SiteData;
  a: Analysis;
  big?: boolean;
}) {
  const top = Math.max(1, ...a.actual, ...a.expected);
  return (
    <div
      className={`flex items-end gap-0.5 ${big ? "h-56 gap-1 border-b border-charcoal" : "h-11"}`}
      aria-hidden="true"
    >
      {site.days.map((d, i) => {
        const lost = Math.max(0, a.expected[i] - a.actual[i]);
        const none = site.kwh[i].every((x) => x === null);
        const tip = none
          ? `${dayMonth(d)}: no data`
          : `${dayMonth(d)}: produced ${units(a.actual[i])}, expected ${units(a.expected[i])}`;
        return (
          <span
            key={d}
            className={`flex flex-1 flex-col justify-end ${big ? "hover:bg-cream/50" : ""} ${
              none ? "border-b-2 border-dotted border-charcoal/40" : ""
            }`}
            style={{ height: "100%" }}
            title={big ? tip : undefined}
          >
            {lost > 0.04 * a.expected[i] && (
              <span
                className="block bg-gold"
                style={{ height: `${(100 * lost) / top}%`, marginBottom: 1 }}
              />
            )}
            <span className="block bg-moss" style={{ height: `${(100 * a.actual[i]) / top}%` }} />
          </span>
        );
      })}
    </div>
  );
}

export function DemoLink() {
  return (
    <Link
      href="/monitor/demo"
      className="rounded-md border border-moss px-3 py-1.5 text-sm font-medium text-moss transition hover:bg-moss hover:text-cream"
    >
      See demo
    </Link>
  );
}
