import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getSites } from "@/lib/monitor/sites";
import { Portfolio } from "@/components/monitor/Portfolio";

export const metadata = {
  title: "Solar Monitor — Brightbox Efficiency",
};

export default async function MonitorPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/monitor");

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
