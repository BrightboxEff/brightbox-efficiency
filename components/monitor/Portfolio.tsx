import Link from "next/link";
import { analyse } from "@/lib/monitor/analyse";
import { pounds } from "@/lib/monitor/format";
import type { Progress, SiteData } from "@/lib/monitor/types";
import { Bars, Key, MonitorBanner } from "./MonitorUI";

const total = (a: number[]) => a.reduce((x, y) => x + y, 0);

export function Portfolio({
  items,
  demo,
}: {
  items: { site: SiteData; progress: Record<string, Progress> }[];
  demo?: boolean;
}) {
  const rows = items
    .map(({ site, progress }) => {
      const a = analyse(site);
      const open = a.faults.filter((f) => progress[f.key]?.status !== "fixed");
      return {
        site,
        a,
        open,
        perDay: total(open.map((f) => f.costPerDay)),
        lost: total(open.map((f) => f.cost)),
      };
    })
    .sort(
      (x, y) =>
        y.perDay - x.perDay ||
        y.open.length - x.open.length ||
        x.site.name.localeCompare(y.site.name)
    );

  const losing = rows.filter((r) => r.perDay > 0).length;
  const faults = total(rows.map((r) => r.open.length));

  return (
    <>
      <MonitorBanner
        title={
          losing
            ? `${losing} ${losing > 1 ? "sites are" : "site is"} losing ${pounds(total(rows.map((r) => r.perDay)), 0)} a day`
            : rows.length
              ? "No site is losing money right now"
              : "Add your first site"
        }
        sub={demo ? "Demo: fictional sites with made-up June 2026 data" : undefined}
        figures={
          rows.length
            ? [
                [String(rows.length), rows.length === 1 ? "site watched" : "sites watched"],
                [pounds(total(rows.map((r) => r.lost)), 0), "lost so far to open faults"],
                [String(faults), faults === 1 ? "open fault" : "open faults"],
              ]
            : []
        }
      />
      <div className="mt-6">
        {rows.length > 0 ? (
          <Key />
        ) : (
          <p className="text-charcoal/70">
            Load a month of daily output and the faults are worked out for you.{" "}
            <Link href="/monitor/new" className="font-medium text-moss underline underline-offset-2">
              Add a site
            </Link>
          </p>
        )}
        <div className="mt-4 divide-y divide-border-muted">
          {rows.map(({ site, a, open, perDay }) => (
            <Link
              key={site.id}
              className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1.6fr)_80px_110px] items-center gap-x-5 gap-y-2 py-3.5 text-charcoal no-underline max-[680px]:grid-cols-[minmax(0,1fr)_auto_auto]"
              href={`${demo ? "/monitor/demo" : "/monitor"}/${site.id}`}
            >
              <div>
                <span className="text-base font-semibold hover:underline">{site.name}</span>
                <div className="text-sm text-charcoal/60">
                  {site.kwp} kWp, {site.brand}
                </div>
                <div
                  className={`text-sm ${open.length ? "font-semibold text-red-700" : "text-charcoal/60"}`}
                >
                  {open.length
                    ? `Needs action: ${open[0].title}${open.length > 1 ? ` and ${open.length - 1} more` : ""}`
                    : "Healthy"}
                </div>
              </div>
              <div className="max-[680px]:col-span-full max-[680px]:row-start-2">
                <Bars site={site} a={a} />
              </div>
              <div className="text-right tabular-nums">
                <strong className="text-lg">{Math.round(a.pct)}%</strong>
                <span className="block text-xs text-charcoal/60">of expected</span>
              </div>
              <div className="text-right tabular-nums">
                <strong className={`text-lg ${perDay ? "font-semibold text-red-700" : ""}`}>
                  {!perDay && open.some((f) => f.kind === "offline") ? "Unknown" : pounds(perDay)}
                </strong>
                <span className="block text-xs text-charcoal/60">lost a day</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
