import type { ReactNode } from "react";
import { analyse, valuePerKwh } from "@/lib/monitor/analyse";
import { dayMonth, pounds, units } from "@/lib/monitor/format";
import { CAUSES, customerUpdate, installerMessage } from "@/lib/monitor/messages";
import type { Progress, SiteData } from "@/lib/monitor/types";
import { CopyButton, FaultProgress } from "./MonitorClient";
import { Bars, Key, MonitorBanner } from "./MonitorUI";

export function SiteView({
  site,
  progress,
  demo,
  children,
}: {
  site: SiteData;
  progress: Record<string, Progress>;
  demo?: boolean;
  children?: ReactNode;
}) {
  const a = analyse(site);
  const open = a.faults.filter((f) => progress[f.key]?.status !== "fixed");
  const lost = open.reduce((t, f) => t + f.cost, 0);
  const update = customerUpdate(site, a, open);
  const span = `${dayMonth(site.days[0])} to ${dayMonth(site.days.at(-1)!)}`;

  return (
    <>
      <MonitorBanner
        title={open.length ? open[0].title : `${site.name} is healthy`}
        sub={`${site.name}, ${site.kwp} kWp, ${site.brand}${demo ? " (fictional)" : ""}`}
        figures={[
          [`${Math.round(a.pct)}%`, "of expected output"],
          [units(a.madeKwh), `made ${span}`],
          [
            !lost && open.some((f) => f.kind === "offline") ? "Unknown" : pounds(lost, 0),
            "lost to open faults",
          ],
        ]}
      />
      <div className="mt-6 space-y-8">
        <section>
          <h2 className="text-lg font-semibold">Output each day</h2>
          <div className="mt-2">
            <Key />
          </div>
          <div className="mt-2">
            <Bars site={site} a={a} big />
          </div>
          <div className="mt-1 flex justify-between text-sm text-charcoal/60">
            <span>{dayMonth(site.days[0])}</span>
            <span>{dayMonth(site.days.at(-1)!)}</span>
          </div>
        </section>

        <section>
          <h2 className="text-lg font-semibold">Each circuit, last 7 days of data</h2>
          <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-x-10 gap-y-2">
            {site.circuits.map((n, c) => (
              <div key={n} className="grid grid-cols-[64px_1fr_48px] items-center gap-2 text-sm">
                <span className="break-all">{n}</span>
                <span className="h-4 bg-cream">
                  <span
                    className="block h-full bg-moss"
                    style={{ width: `${Math.min(100, a.recent[c])}%` }}
                  />
                </span>
                <span
                  className={`text-right tabular-nums ${a.recent[c] < 85 ? "font-semibold text-red-700" : ""}`}
                >
                  {a.recent[c]}%
                </span>
              </div>
            ))}
          </div>
        </section>

        {a.faults.length === 0 && (
          <section>
            <h2 className="text-lg font-semibold">No faults found</h2>
            <p className="mt-1 text-charcoal/70">
              Every circuit is keeping up with the others.
            </p>
          </section>
        )}

        {a.faults.map((f) => {
          const msg = installerMessage(site, f);
          return (
            <div
              key={f.key}
              className="grid gap-6 border-t-2 border-gold pt-4 lg:grid-cols-2"
            >
              <div className="space-y-3">
                <h2 className="text-lg font-semibold">{f.title}</h2>
                <p className="text-charcoal/80">
                  {f.cost ? (
                    <>
                      Since {dayMonth(f.since)}:{" "}
                      <strong className="font-semibold">{pounds(f.cost)} lost</strong>, about{" "}
                      {pounds(f.costPerDay)} a day.
                    </>
                  ) : f.kind === "offline" ? (
                    `Last data: ${dayMonth(f.since)}. The loss can't be worked out until data comes back.`
                  ) : (
                    "No loss counted."
                  )}
                </p>
                <p className="text-charcoal/70">{CAUSES[f.kind]}</p>
                {demo ? (
                  <p className="text-sm text-charcoal/60">
                    Progress and notes are saved on real sites.
                  </p>
                ) : (
                  <FaultProgress
                    siteId={site.id}
                    faultKey={f.key}
                    initial={progress[f.key] ?? { status: "new", note: "" }}
                  />
                )}
              </div>
              <div className="space-y-3">
                <h3 className="font-semibold">Message for the installer</h3>
                <pre className="whitespace-pre-wrap break-all rounded-md bg-cream p-4 font-sans text-sm leading-relaxed">
                  {msg}
                </pre>
                <CopyButton text={msg} />
              </div>
            </div>
          );
        })}

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Customer update</h2>
          <pre className="whitespace-pre-wrap break-all rounded-md bg-cream p-4 font-sans text-sm leading-relaxed">
            {update}
          </pre>
          <CopyButton text={update} />
        </section>

        <details>
          <summary className="min-h-[44px] cursor-pointer pt-2 font-semibold">
            Daily figures, kWh
          </summary>
          <div className="overflow-x-auto">
            <table className="mt-2 border-collapse text-sm tabular-nums">
              <thead>
                <tr>
                  <th className="border-b border-border-muted px-3 py-1.5 text-left font-semibold">
                    Day
                  </th>
                  <th className="border-b border-border-muted px-3 py-1.5 text-right font-semibold">
                    Produced
                  </th>
                  <th className="border-b border-border-muted px-3 py-1.5 text-right font-semibold">
                    Expected
                  </th>
                  {site.circuits.map((c) => (
                    <th
                      key={c}
                      className="border-b border-border-muted px-3 py-1.5 text-right font-semibold"
                    >
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {site.days.map((d, i) => (
                  <tr key={d}>
                    <td className="whitespace-nowrap border-b border-border-muted px-3 py-1 text-left">
                      {dayMonth(d)}
                    </td>
                    <td className="border-b border-border-muted px-3 py-1 text-right">
                      {a.actual[i].toFixed(1)}
                    </td>
                    <td className="border-b border-border-muted px-3 py-1 text-right">
                      {a.expected[i].toFixed(1)}
                    </td>
                    {site.kwh[i].map((x, c) => (
                      <td key={c} className="border-b border-border-muted px-3 py-1 text-right">
                        {x ?? "none"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>

        <p className="text-sm text-charcoal/60">
          Each kWh is valued at {(valuePerKwh(site) * 100).toFixed(1)}p: {site.selfUsePct}% used on
          site at {site.importPence}p and the rest exported at {site.exportPence}p. Expected output
          is judged from the circuits that are working, so dirt or shade affecting every circuit
          equally will not show.
        </p>

        {children}
      </div>
    </>
  );
}
