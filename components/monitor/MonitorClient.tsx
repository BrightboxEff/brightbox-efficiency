"use client";

import { useActionState, useState, useTransition } from "react";
import { addReadings, createSite, deleteSite, saveProgress } from "@/app/monitor/actions";
import type { Progress, Status } from "@/lib/monitor/types";

export function CopyButton({ text }: { text: string }) {
  const [label, setLabel] = useState("Copy message");
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard
          .writeText(text)
          .then(
            () => setLabel("Copied"),
            () => setLabel("Select the text to copy it")
          )
      }
      className="rounded-md border border-charcoal/30 px-3 py-1.5 text-sm font-medium transition hover:bg-cream"
    >
      {label}
    </button>
  );
}

export function FaultProgress({
  siteId,
  faultKey,
  initial,
}: {
  siteId: string;
  faultKey: string;
  initial: Progress;
}) {
  const [status, setStatus] = useState(initial.status);
  const [note, setNote] = useState(initial.note);
  const [message, setMessage] = useState("");
  const [busy, start] = useTransition();
  const save = (s: Status, n: string) =>
    start(async () => {
      try {
        setMessage((await saveProgress(siteId, faultKey, s, n)).ok ? "Saved" : "Not saved. Try again.");
      } catch {
        setMessage("Not saved. Try again.");
      }
    });
  return (
    <div className="grid gap-3">
      <label className="grid gap-1 text-sm font-semibold">
        Progress
        <select
          value={status}
          disabled={busy}
          onChange={(e) => {
            const s = e.target.value as Status;
            setStatus(s);
            save(s, note);
          }}
          className="rounded-md border border-charcoal/30 bg-white px-2 py-2 text-sm font-normal"
        >
          <option value="new">New</option>
          <option value="told">Installer told</option>
          <option value="fixed">Fixed</option>
        </select>
      </label>
      <label className="grid gap-1 text-sm font-semibold">
        Notes
        <input
          value={note}
          maxLength={400}
          placeholder="Who you spoke to, visit date"
          onChange={(e) => {
            setNote(e.target.value);
            setMessage("");
          }}
          className="rounded-md border border-charcoal/30 bg-white px-2 py-2 text-sm font-normal"
        />
      </label>
      <button
        type="button"
        disabled={busy}
        onClick={() => save(status, note)}
        className="justify-self-start rounded-md border border-charcoal/30 px-3 py-1.5 text-sm font-medium transition hover:bg-cream disabled:opacity-60"
      >
        Save note
      </button>
      <p className="text-sm" role="status">
        {message}
      </p>
    </div>
  );
}

function CsvFields() {
  return (
    <>
      <label className="grid gap-1 text-sm font-semibold">
        Daily output file (CSV)
        <input
          name="file"
          type="file"
          accept=".csv,.txt,.tsv"
          className="rounded-md border border-charcoal/30 bg-white px-2 py-2 text-sm font-normal"
        />
      </label>
      <label className="grid gap-1 text-sm font-semibold">
        Or paste it here
        <textarea
          name="csv"
          spellCheck={false}
          placeholder={"Date,1A,1B,1C\n2026-06-01,22.4,22.1,22.6"}
          className="min-h-[150px] rounded-md border border-charcoal/30 bg-white px-2 py-2 font-mono text-sm font-normal"
        />
      </label>
    </>
  );
}

export function NewSiteForm() {
  const [state, action, busy] = useActionState(createSite, {});
  const [, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        start(() => action(f));
      }}
      className="grid max-w-3xl gap-4"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="grid gap-1 text-sm font-semibold">
          Site name
          <input name="name" maxLength={80} className="rounded-md border border-charcoal/30 bg-white px-2 py-2 text-sm font-normal" />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          System size, kWp
          <input name="kwp" inputMode="decimal" className="rounded-md border border-charcoal/30 bg-white px-2 py-2 text-sm font-normal" />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Inverter brand
          <input name="brand" maxLength={40} className="rounded-md border border-charcoal/30 bg-white px-2 py-2 text-sm font-normal" />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="grid gap-1 text-sm font-semibold">
          Used on site, %
          <input name="self" inputMode="decimal" defaultValue="70" className="rounded-md border border-charcoal/30 bg-white px-2 py-2 text-sm font-normal" />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Pays for power, p/kWh
          <input name="imp" inputMode="decimal" defaultValue="24" className="rounded-md border border-charcoal/30 bg-white px-2 py-2 text-sm font-normal" />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Paid for export, p/kWh
          <input name="exp" inputMode="decimal" defaultValue="12" className="rounded-md border border-charcoal/30 bg-white px-2 py-2 text-sm font-normal" />
        </label>
      </div>
      <CsvFields />
      <p className="text-sm text-charcoal/60">
        One row per day: the date, then kWh for each circuit. Name circuits 1A, 1B, 2A and so on, so a whole inverter failing is spotted. Leave a cell empty if there is no reading.
      </p>
      {state.error && (
        <p className="text-sm font-semibold text-red-700" role="alert">
          {state.error}
        </p>
      )}
      <button
        className="justify-self-start rounded-md bg-moss px-4 py-2.5 font-medium text-cream transition hover:bg-moss/90 disabled:opacity-60"
        disabled={busy}
      >
        {busy ? "Checking" : "Check this site"}
      </button>
    </form>
  );
}

export function AddReadingsForm({ siteId }: { siteId: string }) {
  const [state, action, busy] = useActionState(addReadings.bind(null, siteId), {});
  return (
    <form action={action} className="grid max-w-3xl gap-4">
      <CsvFields />
      {state.error && (
        <p className="text-sm font-semibold text-red-700" role="alert">
          {state.error}
        </p>
      )}
      {state.done && <p role="status">{state.done}</p>}
      <button
        className="justify-self-start rounded-md bg-moss px-4 py-2.5 font-medium text-cream transition hover:bg-moss/90 disabled:opacity-60"
        disabled={busy}
      >
        {busy ? "Saving" : "Add these days"}
      </button>
    </form>
  );
}

export function DeleteSite({ siteId }: { siteId: string }) {
  const [sure, setSure] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, start] = useTransition();
  return (
    <div className="grid gap-3">
      <button
        type="button"
        disabled={busy}
        onClick={() =>
          sure
            ? start(async () => {
                const r = await deleteSite(siteId);
                setFailed(r?.ok === false);
              })
            : setSure(true)
        }
        className="justify-self-start rounded-md border border-red-700 px-3 py-1.5 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-60"
      >
        {sure ? "Press again to delete for good" : "Delete this site"}
      </button>
      {failed && (
        <p className="text-sm font-semibold text-red-700" role="alert">
          That site could not be deleted. Try again.
        </p>
      )}
    </div>
  );
}
