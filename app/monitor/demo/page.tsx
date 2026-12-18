import { Portfolio } from "@/components/monitor/Portfolio";
import { SAMPLE_SITES } from "@/lib/monitor/sample";

export const metadata = {
  title: "Demo — Solar Monitor — Brightbox Efficiency",
};

export default function DemoPage() {
  return <Portfolio demo items={SAMPLE_SITES.map((site) => ({ site, progress: {} }))} />;
}
