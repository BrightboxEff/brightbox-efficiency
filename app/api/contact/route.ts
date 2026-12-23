/**
 * app/api/contact/route.ts
 * Public contact form endpoint — emails the submission to the Brightbox team.
 */

import { NextRequest, NextResponse } from "next/server";
import { BRAND } from "@/lib/brand";
import { rateLimit } from "@/lib/rateLimit";
import { sendContactFormEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, "contact", 5);
  if (limited) return limited;

  const { name, email, message } = await req.json().catch(() => ({}));

  if ([name, email, message].some((v) => typeof v !== "string" || !v) || !email.includes("@")) {
    return NextResponse.json(
      { error: "Please fill in your name, a valid email, and a message." },
      { status: 400 }
    );
  }
  if (message.length > 5000 || name.length > 200 || email.length > 320) {
    return NextResponse.json({ error: "Message is too long." }, { status: 400 });
  }

  await sendContactFormEmail({
    to: BRAND.contactEmail,
    name,
    fromEmail: email,
    message,
  });

  return NextResponse.json({ ok: true });
}
