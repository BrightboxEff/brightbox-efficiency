/**
 * app/api/tutoring-checkout/route.ts
 * Tutoring is now quoted individually — this route is kept as a stub
 * to avoid 404s from old links but no longer creates Stripe sessions.
 */

import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Tutoring is now quoted individually. Please contact us for a quotation." },
    { status: 410 }
  );
}
