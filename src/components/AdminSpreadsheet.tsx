"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, Upload } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { toCsv } from "@/lib/csv";
import { SHEET_SELECT, planImport, recordsToCsv, type ImportPlan, type SheetRecord } from "@/lib/restaurantSheet";

const PAGE = 1000;
const PREVIEW_LIMIT = 100;

type PageResult = { data: unknown[] | null; error: { message: string } | null };

/** Supabase returns at most 1000 rows at a time, so read page by page. */
async function fetchAll<T>(table: string, select: string): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = (await supabase
      .from(table)
      .select(select)
      .order("id")
      .range(from, from + PAGE - 1)) as PageResult;
    if (error) throw new Error(error.message);
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < PAGE) return rows;
  }
}

function saveFile(name: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `foodpatrons-${name}-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

async function fetchRestaurants() {
  const records = await fetchAll<SheetRecord>("restaurants", SHEET_SELECT);
  return records.sort((a, b) => a.name.localeCompare(b.name));
}

// Download-only lists. Related restaurant names are pulled in so ids aren't needed.
const REPORTS = [
  { key: "bookings", label: "Table bookings", table: "reservations", select: "*, restaurants(name)" },
  { key: "offer-claims", label: "Offer claims", table: "coupon_claims", select: "*, restaurants(name)" },
  { key: "customers", label: "Accounts", table: "profiles", select: "*" },
  { key: "newsletter", label: "Newsletter emails", table: "newsletter_subscribers", select: "*" },
  { key: "applications", label: "Restaurant applications", table: "restaurant_applications", select: "*" },
];

function reportToCsv(rows: Record<string, unknown>[]): string {
  const flat = rows.map((row) => {
    const { restaurants, ...rest } = row as Record<string, unknown> & { restaurants?: { name?: string } | null };
    return restaurants === undefined ? rest : { restaurant: restaurants?.name ?? "", ...rest };
  });
  const headers = Object.keys(flat[0]);
  return toCsv(
    headers,
    flat.map((row) =>
      headers.map((h) => {
        const value = (row as Record<string, unknown>)[h];
        if (value === null || value === undefined) return "";
        return typeof value === "object" ? JSON.stringify(value) : String(value);
      }),
    ),
  );
}

export default function AdminSpreadsheet() {
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState<{ saved: number; failed: string[] } | null>(null);

  async function run(label: string, task: () => Promise<void>) {
    setBusy(label);
    setError("");
    setMessage("");
    try {
      await task();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy("");
    }
  }

  const downloadRestaurants = () =>
    run("Preparing your sheet…", async () => {
      const records = await fetchRestaurants();
      saveFile("restaurants", recordsToCsv(records));
      setMessage(`Downloaded ${records.length} restaurants.`);
    });

  const downloadReport = (report: (typeof REPORTS)[number]) =>
    run(`Preparing ${report.label.toLowerCase()}…`, async () => {
      const rows = await fetchAll<Record<string, unknown>>(report.table, report.select);
      if (rows.length === 0) {
        setMessage(`${report.label}: nothing to download yet.`);
        return;
      }
      saveFile(report.key, reportToCsv(rows));
      setMessage(`${report.label}: downloaded ${rows.length} rows.`);
    });

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets the same file be picked again after fixing it
    if (!file) return;
    setPlan(null);
    setResult(null);
    run("Checking your sheet…", async () => {
      if (!/\.(csv|tsv|txt)$/i.test(file.name)) {
        throw new Error("Upload a .csv file. In Google Sheets: File → Download → Comma-separated values (.csv).");
      }
      const [text, records] = await Promise.all([file.text(), fetchRestaurants()]);
      setFileName(file.name);
      setPlan(planImport(text, records));
    });
  }

  const apply = () =>
    run("Saving…", async () => {
      if (!plan) return;
      const failed: string[] = [];
      let saved = 0;
      const total = plan.updates.length + plan.creates.length;

      for (const update of plan.updates) {
        // Only saves if the row is still the version that was checked above.
        const { data, error } = await supabase
          .from("restaurants")
          .update(update.patch)
          .eq("id", update.id)
          .eq("updated_at", update.expectedUpdatedAt)
          .select("id");
        if (error) failed.push(`Row ${update.rowNumber} (${update.name}): ${error.message}`);
        else if (!data?.length) {
          failed.push(
            `Row ${update.rowNumber} (${update.name}): not saved. It changed just now, or your account isn't allowed to edit it.`,
          );
        } else saved += 1;
        setBusy(`Saving ${saved + failed.length} of ${total}…`);
      }

      for (const create of plan.creates) {
        const { data, error } = await supabase.from("restaurants").insert(create.insert).select("id");
        if (error || !data?.length) {
          failed.push(`Row ${create.rowNumber} (${create.name}): ${error?.message ?? "not saved."}`);
        } else saved += 1;
        setBusy(`Saving ${saved + failed.length} of ${total}…`);
      }

      setResult({ saved, failed });
      setPlan(null);
    });

  const changeCount = plan ? plan.updates.length + plan.creates.length : 0;
  const erasing = plan?.updates.reduce((n, u) => n + u.changes.filter((c) => c.to === "").length, 0) ?? 0;
  const button =
    "flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-60";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
          <FileSpreadsheet className="h-5 w-5 text-primary" />
          Edit restaurants in a spreadsheet
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">Three steps. Nothing changes until you press Save.</p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
          <p className="text-sm font-bold text-foreground">1. Download</p>
          <p className="flex-1 text-sm text-muted-foreground">Every restaurant, one per row.</p>
          <button
            type="button"
            onClick={downloadRestaurants}
            disabled={!!busy}
            className={`${button} bg-primary text-primary-foreground hover:bg-primary/90`}
          >
            <Download className="h-4 w-4" />
            Download restaurants
          </button>
        </div>
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
          <p className="text-sm font-bold text-foreground">2. Edit</p>
          <p className="flex-1 text-sm text-muted-foreground">
            In Google Sheets: File → Import → Upload. Untick “Convert text to numbers, dates, and formulas” so phone
            numbers stay intact. When done: File → Download → CSV.
          </p>
          <a
            href="https://sheets.new"
            target="_blank"
            rel="noopener noreferrer"
            className={`${button} border border-border text-foreground hover:bg-muted`}
          >
            Open a new Google Sheet
          </a>
        </div>
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
          <p className="text-sm font-bold text-foreground">3. Upload and check</p>
          <p className="flex-1 text-sm text-muted-foreground">You&apos;ll see every change before it&apos;s saved.</p>
          <label
            className={`${button} cursor-pointer bg-secondary text-secondary-foreground hover:bg-secondary/90 ${
              busy ? "pointer-events-none opacity-60" : ""
            }`}
          >
            <Upload className="h-4 w-4" />
            Upload edited sheet
            <input type="file" accept=".csv,.tsv,.txt,text/csv" onChange={handleFile} className="sr-only" />
          </label>
        </div>
      </div>

      <details className="rounded-2xl border border-border bg-card p-4 text-sm text-foreground/80">
        <summary className="cursor-pointer font-bold text-foreground">How editing works</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>A blank cell leaves that value as it is. To erase a value, type (clear).</li>
          <li>To add a restaurant, add a row with the id left empty and a name filled in.</li>
          <li>Removing a row never deletes a restaurant. To hide one, set status to rejected.</li>
          <li>Don&apos;t edit the id or version columns.</li>
          <li>
            map_pin is information only. For “needs exact pin” or “missing”, paste the place&apos;s latitude and longitude
            from Google Maps (right-click the spot) so it can appear in “near you”.
          </li>
          <li>Using Excel? Save as “CSV UTF-8” so Bangla and ৳ survive.</li>
        </ul>
      </details>

      {busy && (
        <p role="status" className="text-sm font-semibold text-primary">
          {busy}
        </p>
      )}
      {message && <p className="text-sm text-foreground">{message}</p>}
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {result && (
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-foreground">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Saved {result.saved} {result.saved === 1 ? "restaurant" : "restaurants"}.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            The website updates within about a minute. Download a fresh sheet before your next round of edits.
          </p>
          {result.failed.length > 0 && (
            <ul className="mt-2 space-y-1 text-sm text-red-700">
              {result.failed.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {plan?.fileError && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {plan.fileError}
        </p>
      )}

      {plan && !plan.fileError && (
        <div className="rounded-2xl border border-primary/40 bg-card p-4">
          <p className="text-sm font-bold text-foreground">Check {fileName}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {plan.updates.length} to update · {plan.creates.length} new · {plan.unchanged} unchanged ·{" "}
            {plan.problems.length} skipped
          </p>
          {plan.ignoredColumns.length > 0 && (
            <p className="mt-1 text-xs text-muted-foreground">Ignored columns: {plan.ignoredColumns.join(", ")}</p>
          )}
          {erasing > 0 && (
            <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-red-700">
              <AlertTriangle className="h-4 w-4" />
              {erasing} {erasing === 1 ? "value will be erased" : "values will be erased"}.
            </p>
          )}

          {plan.problems.length > 0 && (
            <div className="mt-3 rounded-xl bg-red-50 p-3">
              <p className="text-sm font-bold text-red-800">Skipped (fix these and upload again)</p>
              <ul className="mt-1 max-h-48 space-y-1 overflow-y-auto text-sm text-red-700">
                {plan.problems.map((p) => (
                  <li key={`${p.rowNumber}-${p.message}`}>
                    Row {p.rowNumber}, {p.name}: {p.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {plan.warnings.length > 0 && (
            <div className="mt-3 rounded-xl bg-amber-50 p-3">
              <p className="text-sm font-bold text-amber-900">Worth a look</p>
              <ul className="mt-1 max-h-40 space-y-1 overflow-y-auto text-sm text-amber-800">
                {plan.warnings.map((w) => (
                  <li key={`${w.rowNumber}-${w.message}`}>
                    Row {w.rowNumber}, {w.name}: {w.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {changeCount > 0 && (
            <ul className="mt-3 max-h-80 space-y-2 overflow-y-auto">
              {plan.creates.slice(0, PREVIEW_LIMIT).map((c) => (
                <li key={`new-${c.rowNumber}`} className="rounded-xl border border-border p-3 text-sm">
                  <span className="font-bold text-emerald-700">New:</span> {c.name}
                </li>
              ))}
              {plan.updates.slice(0, PREVIEW_LIMIT).map((u) => (
                <li key={u.id} className="rounded-xl border border-border p-3 text-sm">
                  <p className="font-bold text-foreground">{u.name}</p>
                  {u.changes.map((c) => (
                    <p key={c.column} className="break-words text-muted-foreground">
                      {c.column}: <span className="line-through">{c.from || "(empty)"}</span> →{" "}
                      <span className={c.to ? "font-semibold text-foreground" : "font-semibold text-red-700"}>
                        {c.to || "(erased)"}
                      </span>
                    </p>
                  ))}
                </li>
              ))}
            </ul>
          )}
          {(plan.updates.length > PREVIEW_LIMIT || plan.creates.length > PREVIEW_LIMIT) && (
            <p className="mt-1 text-xs text-muted-foreground">
              Showing the first {PREVIEW_LIMIT} of each. All of them will be saved.
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            {changeCount > 0 ? (
              <button
                type="button"
                onClick={apply}
                disabled={!!busy}
                className={`${button} bg-primary text-primary-foreground hover:bg-primary/90`}
              >
                Save {changeCount} {changeCount === 1 ? "change" : "changes"}
              </button>
            ) : (
              <p className="text-sm text-foreground">There&apos;s nothing to save.</p>
            )}
            <button
              type="button"
              onClick={() => setPlan(null)}
              disabled={!!busy}
              className={`${button} border border-border text-foreground hover:bg-muted`}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div>
        <h2 className="text-lg font-bold text-foreground">Download other lists</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          For viewing and record-keeping only. These contain people&apos;s names, phone numbers and emails, so keep the
          files private and don&apos;t share the Google Sheet by public link.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {REPORTS.map((report) => (
            <button
              key={report.key}
              type="button"
              onClick={() => downloadReport(report)}
              disabled={!!busy}
              className={`${button} border border-border text-foreground hover:bg-muted`}
            >
              <Download className="h-4 w-4 text-primary" />
              {report.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
