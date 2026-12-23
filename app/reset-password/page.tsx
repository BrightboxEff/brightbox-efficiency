"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [ready, setReady] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  // The client swaps the code in the emailed link for a session as it starts.
  useEffect(() => {
    createClient()
      .auth.getSession()
      .then(({ data }) => setReady(!!data.session));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error: updateError } = await createClient().auth.updateUser({ password });

    setLoading(false);
    if (updateError) setError(updateError.message);
    else setDone(true);
  }

  return (
    <div className="mx-auto max-w-md py-16">
      <h1 className="text-2xl font-semibold text-charcoal">Choose a new password</h1>

      {done ? (
        <p className="mt-4 text-charcoal/80">
          Password updated.{" "}
          <Link href="/calculator" className="text-moss underline underline-offset-2">
            Continue
          </Link>
        </p>
      ) : ready === false ? (
        <p className="mt-4 text-charcoal/80">
          This link has expired or was opened in a different browser.{" "}
          <Link href="/forgot-password" className="text-moss underline underline-offset-2">
            Request a new one
          </Link>
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-charcoal">
              New password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-md border border-border-muted bg-white px-3 py-2 text-charcoal focus:border-moss focus:outline-none focus:ring-1 focus:ring-moss"
            />
          </div>
          {error && <p className="text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={loading || !ready} className="w-full rounded-md bg-moss px-4 py-2.5 font-medium text-cream transition hover:bg-moss/90 disabled:opacity-60">
            {loading ? "Saving…" : "Save password"}
          </button>
        </form>
      )}
    </div>
  );
}
