import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getSite } from "@/lib/monitor/sites";
import { SiteView } from "@/components/monitor/SiteView";
import { AddReadingsForm, DeleteSite } from "@/components/monitor/MonitorClient";

export const metadata = {
  title: "Site — Solar Monitor — Brightbox Efficiency",
};

export default async function SitePage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/monitor");

  const stored = await getSite(supabase, params.id);
  if (!stored) notFound();

  return (
    <>
      <div className="mb-4">
        <Link href="/monitor" className="text-sm font-medium text-moss underline underline-offset-2">
          &larr; All sites
        </Link>
      </div>
      <SiteView site={stored.site} progress={stored.progress}>
        <section className="mt-8 space-y-4">
          <h2 className="text-lg font-semibold">Add more data</h2>
          <AddReadingsForm siteId={stored.site.id} />
        </section>
        <section className="mt-8">
          <DeleteSite siteId={stored.site.id} />
        </section>
      </SiteView>
    </>
  );
}
