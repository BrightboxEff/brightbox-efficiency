import { notFound } from "next/navigation";
import Link from "next/link";
import { SAMPLE_SITES } from "@/lib/monitor/sample";
import { SiteView } from "@/components/monitor/SiteView";

export const metadata = {
  title: "Demo Site — Solar Monitor — Brightbox Efficiency",
};

export default async function DemoSitePage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const site = SAMPLE_SITES.find((s) => s.id === params.id);
  if (!site) notFound();

  return (
    <>
      <div className="mb-4">
        <Link href="/monitor/demo" className="text-sm font-medium text-moss underline underline-offset-2">
          &larr; Demo sites
        </Link>
      </div>
      <SiteView site={site} progress={{}} demo />
    </>
  );
}
