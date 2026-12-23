import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getSites } from "@/lib/monitor/sites";
import { Portfolio } from "@/components/monitor/Portfolio";
import { MONITOR_TIERS } from "@/lib/pricing";
import { BRAND } from "@/lib/brand";

export const metadata = {
  title: "Solar Monitor — Brightbox Efficiency",
  description:
    "Spot faults across your solar portfolio, see what they cost, and get the message to send your installer. Pricing from £19/month.",
};

function MonitorLanding() {
  return (
    <div className="mx-auto max-w-3xl py-12">
      <div className="rounded-xl bg-moss p-8 text-cream">
        <h1 className="text-3xl font-semibold">Solar Monitor</h1>
        <p className="mt-2 text-cream/80">
          Spot faults across your solar portfolio, see exactly what they&apos;re
          costing you, and get a ready-made message to send your installer —
          before a small problem becomes an expensive one.
        </p>
      </div>

      <section className="mt-10">
        <h2 className="text-xl font-semibold text-charcoal">Built for landlords and property developers</h2>
        <p className="mt-2 text-charcoal/70">
          If you manage multiple buildings with rooftop solar, you need to know
          when something stops working — and what it&apos;s costing you while
          you wait. The Solar Monitor watches every circuit on every site,
          compares them against each other, and flags anything that looks wrong.
        </p>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-border-muted bg-white p-5 shadow-sm">
            <p className="text-2xl font-semibold text-moss">Detect</p>
            <p className="mt-1 text-sm text-charcoal/70">
              Automatic fault detection by comparing circuits on the same day —
              no weather data or hardware needed.
            </p>
          </div>
          <div className="rounded-lg border border-border-muted bg-white p-5 shadow-sm">
            <p className="text-2xl font-semibold text-gold">Quantify</p>
            <p className="mt-1 text-sm text-charcoal/70">
              See the daily cost of every fault in pounds — know whether it&apos;s
              worth chasing or can wait.
            </p>
          </div>
          <div className="rounded-lg border border-border-muted bg-white p-5 shadow-sm">
            <p className="text-2xl font-semibold text-charcoal">Act</p>
            <p className="mt-1 text-sm text-charcoal/70">
              Get a ready-made message for your installer with the fault details,
              likely causes, and what to check.
            </p>
          </div>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-semibold text-charcoal">Pricing</h2>
        <p className="mt-2 text-charcoal/70">
          Monthly per site, based on system size. No lock-in — cancel any time.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MONITOR_TIERS.map((tier) => (
            <div
              key={tier.key}
              className="flex flex-col rounded-lg border border-border-muted bg-white p-5 shadow-sm"
            >
              <p className="text-sm font-medium text-charcoal/60">{tier.label}</p>
              <p className="mt-1 text-2xl font-semibold text-moss">
                {tier.monthlyGbp !== null ? `£${tier.monthlyGbp}` : "Custom"}
              </p>
              <p className="text-xs text-charcoal/50">
                {tier.monthlyGbp !== null ? "per site / month" : "get in touch"}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-semibold text-charcoal">See it in action</h2>
        <p className="mt-2 text-charcoal/70">
          The demo shows 10 fictional sites with made-up data — real fault
          detection, real messages, no sign-up needed.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/monitor/demo"
            className="rounded-md bg-moss px-5 py-2.5 font-medium text-cream transition hover:bg-moss/90"
          >
            Try the demo
          </Link>
          <a
            href={`mailto:${BRAND.contactEmail}?subject=${encodeURIComponent("Solar Monitor enquiry")}`}
            className="rounded-md bg-gold px-5 py-2.5 font-medium text-charcoal transition hover:bg-gold/90"
          >
            Request a quotation
          </a>
        </div>
      </section>

      <section className="mt-10 rounded-lg border border-border-muted bg-cream p-6">
        <h2 className="text-lg font-semibold text-charcoal">How it works</h2>
        <ol className="mt-4 space-y-3 text-sm text-charcoal/80">
          <li>
            <span className="font-medium text-charcoal">1. Share your data.</span>{" "}
            Download your generation logs from your inverter portal (Huawei, SolarEdge,
            Fronius, Solis, or similar) — or give us viewer access and we&apos;ll pull
            the data on your behalf.
          </li>
          <li>
            <span className="font-medium text-charcoal">2. We set up your site.</span>{" "}
            Your circuits, dates, and readings are loaded into the monitor. If you gave
            us viewer access, we keep it up to date automatically.
          </li>
          <li>
            <span className="font-medium text-charcoal">3. See faults instantly.</span>{" "}
            The monitor compares every circuit against its peers on the same day. If one is
            underperforming, you&apos;ll see what&apos;s likely wrong, what it&apos;s costing,
            and get a ready-made message to send your installer.
          </li>
        </ol>
      </section>
    </div>
  );
}

export default async function MonitorPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return <MonitorLanding />;

  const items = await getSites(supabase);

  return (
    <>
      <Portfolio items={items} />
      <div className="mt-8 flex gap-3">
        <Link
          href="/monitor/new"
          className="rounded-md bg-moss px-4 py-2.5 font-medium text-cream transition hover:bg-moss/90"
        >
          Add a site
        </Link>
      </div>
    </>
  );
}
