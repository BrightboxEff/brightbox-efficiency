"use client";

import { BRAND } from "@/lib/brand";

export default function TutoringPurchaseForm() {
  return (
    <div className="rounded-lg border border-border-muted bg-cream p-6 text-center">
      <h2 className="text-lg font-semibold text-charcoal">Request a quotation</h2>
      <p className="mt-2 text-sm text-charcoal/70">
        Every learner&apos;s needs are different, so tutoring is scoped and quoted
        individually. Tell us a bit about what you&apos;re preparing for and
        we&apos;ll get back to you.
      </p>
      <a
        href={`mailto:${BRAND.contactEmail}?subject=${encodeURIComponent("Interview tutoring enquiry")}`}
        className="mt-4 inline-block rounded-md bg-gold px-5 py-2.5 font-medium text-charcoal transition hover:bg-gold/90"
      >
        Email {BRAND.contactEmail}
      </a>
    </div>
  );
}
