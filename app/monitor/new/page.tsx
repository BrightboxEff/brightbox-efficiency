import { NewSiteForm } from "@/components/monitor/MonitorClient";

export const metadata = {
  title: "Add a site — Solar Monitor — Brightbox Efficiency",
};

export default function NewSitePage() {
  return (
    <>
      <h1 className="text-2xl font-semibold text-charcoal">Add a site</h1>
      <div className="mt-6">
        <NewSiteForm />
      </div>
    </>
  );
}
