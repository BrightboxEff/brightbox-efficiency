/**
 * lib/rateLimit.ts
 * Basic per-IP limit for public endpoints. Counts live in memory, so each
 * serverless instance counts separately and restarts reset them: this slows
 * casual flooding, it is not a hard guarantee.
 */

import { NextRequest, NextResponse } from "next/server";

const hits = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(req: NextRequest, name: string, max: number, windowMs = 10 * 60 * 1000) {
  // Vercel sets these headers itself, so a client can't spoof them there.
  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";
  const key = `${name}:${ip}`;
  const now = Date.now();

  if (hits.size > 10000) hits.clear();
  const entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }
  if (++entry.count <= max) return null;

  return NextResponse.json(
    { error: "Too many requests. Please try again in a few minutes." },
    { status: 429, headers: { "Retry-After": String(Math.ceil((entry.resetAt - now) / 1000)) } }
  );
}
