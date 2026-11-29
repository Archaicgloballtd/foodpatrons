/**
 * Turns the restaurants table into a spreadsheet and turns an edited
 * spreadsheet back into a list of safe changes. No database calls here, so the
 * rules can be tested on their own.
 *
 * The rules, in plain words:
 *  - A blank cell means "leave it as it is". Type (clear) to erase a value.
 *  - A row with an empty id is a new restaurant.
 *  - Removing a row from the sheet never deletes anything.
 *  - A row that was changed on the website after the download is skipped.
 */
import { parseCsv, toCsv, unprotectCell } from "./csv";
import { roughPinIds } from "./geo";

export const SHEET_SELECT =
  "id, name, area, cuisine, address, phone, whatsapp, email, opening_hours, price_range, description, tags, latitude, longitude, cover_image_url, image_url, status, is_featured, is_open, updated_at";

export type SheetRecord = {
  id: string;
  name: string;
  area: string | null;
  cuisine: string | null;
  address: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  opening_hours: string | null;
  price_range: string | null;
  description: string | null;
  tags: string[] | null;
  latitude: number | null;
  longitude: number | null;
  cover_image_url: string | null;
  image_url: string | null;
  status: string;
  is_featured: boolean;
  is_open: boolean;
  updated_at: string;
};

type Kind = "text" | "phone" | "email" | "url" | "latitude" | "longitude" | "tags" | "status" | "yesno";
type Column = { header: string; field: keyof SheetRecord; kind: Kind; clearable: boolean };

const column = (header: string, kind: Kind = "text", field = header as keyof SheetRecord, clearable = true): Column => ({
  header,
  field,
  kind,
  clearable,
});

const COLUMNS: Column[] = [
  column("name", "text", "name", false),
  column("area"),
  column("cuisine"),
  column("address"),
  column("phone", "phone"),
  column("whatsapp", "phone"),
  column("email", "email"),
  column("opening_hours"),
  column("price_range"),
  column("description"),
  column("tags", "tags"),
  column("latitude", "latitude"),
  column("longitude", "longitude"),
  column("photo_url", "url", "cover_image_url"),
  column("status", "status", "status", false),
  column("featured", "yesno", "is_featured", false),
  column("open", "yesno", "is_open", false),
];

const HEADERS = ["id", ...COLUMNS.map((c) => c.header), "map_pin", "version"];
const CLEAR = "(clear)";

/** A short stamp of when the row last changed. Plain text, so spreadsheets don't reformat it. */
function versionOf(record: SheetRecord): string {
  return `v${Date.parse(record.updated_at)}`;
}

function currentValue(record: SheetRecord, col: Column): unknown {
  if (col.header === "photo_url") return record.cover_image_url ?? record.image_url;
  return record[col.field];
}

function display(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "yes" : "no";
  if (Array.isArray(value)) return value.join("; ");
  return String(value);
}

export function recordsToCsv(records: SheetRecord[]): string {
  const rough = roughPinIds(records);
  const rows = records.map((record) => [
    record.id,
    ...COLUMNS.map((col) => display(currentValue(record, col))),
    record.latitude == null || record.longitude == null ? "missing" : rough.has(record.id) ? "needs exact pin" : "ok",
    versionOf(record),
  ]);
  return toCsv(HEADERS, rows);
}

export type Change = { column: string; from: string; to: string };
export type Patch = Record<string, string | number | boolean | string[] | null>;
export type PlannedUpdate = {
  rowNumber: number;
  id: string;
  name: string;
  changes: Change[];
  patch: Patch;
  expectedUpdatedAt: string;
};
export type PlannedCreate = { rowNumber: number; name: string; insert: Patch };
export type RowNote = { rowNumber: number; name: string; message: string };

export type ImportPlan = {
  updates: PlannedUpdate[];
  creates: PlannedCreate[];
  /** Rows that will be skipped, and why. */
  problems: RowNote[];
  /** Things worth a look that don't block the row. */
  warnings: RowNote[];
  unchanged: number;
  ignoredColumns: string[];
  /** Set when the whole file can't be used. */
  fileError?: string;
};

const normalise = (value: string) => value.replace(/\r\n?/g, "\n").trim();

type Parsed =
  | { ok: true; value: string | number | boolean | string[] | null; note?: string }
  | { ok: false; message: string };

function parseValue(cell: string, col: Column): Parsed {
  const label = col.header;
  switch (col.kind) {
    case "phone": {
      if (/^\d(\.\d+)?e\+\d+$/i.test(cell)) {
        return {
          ok: false,
          message: `${label} was turned into "${cell}" by the spreadsheet. Format that column as plain text and retype it.`,
        };
      }
      // Spreadsheets drop the leading 0 or + from numbers; put it back.
      if (/^1[3-9]\d{8}$/.test(cell)) return { ok: true, value: `0${cell}`, note: `added the leading 0 to ${label}` };
      if (/^8801[3-9]\d{8}$/.test(cell)) return { ok: true, value: `+${cell}` };
      return { ok: true, value: cell };
    }
    case "email":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cell)
        ? { ok: true, value: cell }
        : { ok: false, message: `"${cell}" is not an email address.` };
    case "url":
      return /^(https?:\/\/|\/)\S+$/i.test(cell)
        ? { ok: true, value: cell }
        : { ok: false, message: `${label} must be a web link starting with https://` };
    case "latitude":
    case "longitude": {
      const number = Number(cell);
      const limit = col.kind === "latitude" ? 90 : 180;
      return Number.isFinite(number) && Math.abs(number) <= limit
        ? { ok: true, value: number }
        : { ok: false, message: `"${cell}" is not a valid ${label}.` };
    }
    case "tags":
      return {
        ok: true,
        value: cell
          .split(/[;,|]/)
          .map((tag) => tag.trim())
          .filter(Boolean),
      };
    case "status": {
      const status = cell.toLowerCase();
      return ["approved", "pending", "rejected"].includes(status)
        ? { ok: true, value: status }
        : { ok: false, message: `status must be approved, pending or rejected (got "${cell}").` };
    }
    case "yesno": {
      const word = cell.toLowerCase();
      if (["yes", "true", "1"].includes(word)) return { ok: true, value: true };
      if (["no", "false", "0"].includes(word)) return { ok: true, value: false };
      return { ok: false, message: `${label} must be yes or no (got "${cell}").` };
    }
    default:
      return { ok: true, value: cell };
  }
}

function isSame(cell: string, current: unknown, next: unknown, col: Column): boolean {
  const shown = normalise(display(current));
  if (cell === shown) return true;
  if (current === null || current === undefined) return next === null || (Array.isArray(next) && next.length === 0);
  if (col.kind === "latitude" || col.kind === "longitude") {
    // Spreadsheets round long decimals; under about a metre isn't an edit.
    return typeof next === "number" && Math.abs(next - Number(current)) < 0.00001;
  }
  if (col.kind === "phone" && /^\+?\d+$/.test(shown) && /^\d+$/.test(cell)) {
    return cell.replace(/^0+/, "") === shown.replace(/^\+/, "").replace(/^0+/, "");
  }
  if (Array.isArray(next)) return Array.isArray(current) && next.join("|") === current.join("|");
  if (typeof next === "boolean") return next === current;
  return typeof next === "string" && normalise(next) === shown;
}

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return `${base}-${Math.random().toString(36).slice(2, 8)}`;
}

const placeKey = (name: string, area: string | null) =>
  `${name.trim().toLowerCase()}|${(area ?? "").trim().toLowerCase()}`;

export function planImport(csvText: string, records: SheetRecord[]): ImportPlan {
  const plan: ImportPlan = { updates: [], creates: [], problems: [], warnings: [], unchanged: 0, ignoredColumns: [] };

  if (csvText.includes("�")) {
    plan.fileError =
      "Some letters in this file are garbled. In Excel, save it as “CSV UTF-8”. Google Sheets does this automatically.";
    return plan;
  }

  const table = parseCsv(csvText);
  const headers = (table[0] ?? []).map((h) => h.trim().toLowerCase());
  if (!headers.includes("id") || !headers.includes("name")) {
    plan.fileError =
      "This doesn't look like the restaurants sheet: the first row needs “id” and “name” columns. Start from a downloaded copy.";
    return plan;
  }
  const known = new Set(HEADERS);
  plan.ignoredColumns = headers.filter((h) => h && !known.has(h));

  const byId = new Map(records.map((r) => [r.id, r]));
  const existingPlaces = new Set(records.map((r) => placeKey(r.name, r.area)));
  const seenIds = new Set<string>();
  const hasVersion = headers.includes("version");
  if (!hasVersion) {
    plan.warnings.push({
      rowNumber: 1,
      name: "Whole sheet",
      message: "No “version” column, so newer changes made on the website can't be detected and would be overwritten.",
    });
  }

  table.slice(1).forEach((cells, index) => {
    const rowNumber = index + 2; // as numbered in the spreadsheet
    if (cells.every((c) => c.trim() === "")) return;

    const get = (header: string) => {
      const at = headers.indexOf(header);
      return at === -1 ? "" : unprotectCell(normalise(cells[at] ?? ""));
    };

    const id = get("id");
    const record = id ? byId.get(id) : undefined;
    const name = get("name") || record?.name || "(no name)";
    const skip = (message: string) => plan.problems.push({ rowNumber, name, message });

    if (id && !record) return skip("This id doesn't match any restaurant. Don't edit the id column.");
    if (id && seenIds.has(id)) return skip("The same id appears twice. Leave the id empty on copied rows.");
    if (id) seenIds.add(id);

    const changes: Change[] = [];
    const patch: Patch = {};
    const notes: string[] = [];
    const errors: string[] = [];

    for (const col of COLUMNS) {
      const cell = get(col.header);
      if (cell === "") continue;
      const current = record ? currentValue(record, col) : null;

      let next: string | number | boolean | string[] | null;
      if (cell.toLowerCase() === CLEAR) {
        if (!col.clearable) {
          errors.push(`${col.header} can't be cleared.`);
          continue;
        }
        next = col.kind === "tags" ? [] : null;
        if (display(current) === "") continue;
      } else {
        if (record && cell === normalise(display(current))) continue;
        // Saving without UTF-8 turns Bangla and ৳ into question marks.
        if (cell.includes("??") && /[^\x00-\x7F]/.test(display(current))) {
          errors.push(`${col.header} turned into question marks. Save the file as “CSV UTF-8”.`);
          continue;
        }
        const parsed = parseValue(cell, col);
        if (!parsed.ok) {
          errors.push(parsed.message);
          continue;
        }
        next = parsed.value;
        if (record && isSame(cell, current, next, col)) continue;
        if (parsed.note) notes.push(parsed.note);
      }

      patch[col.field] = next;
      changes.push({ column: col.header, from: display(current), to: display(next) });
    }

    if (errors.length > 0) return skip(errors.join(" "));
    if (record && changes.length === 0) {
      plan.unchanged += 1;
      return;
    }

    if ("cover_image_url" in patch) patch.image_url = patch.cover_image_url;
    if ("status" in patch) patch.is_approved = patch.status === "approved";

    const lat = "latitude" in patch ? patch.latitude : (record?.latitude ?? null);
    const lng = "longitude" in patch ? patch.longitude : (record?.longitude ?? null);
    if ("latitude" in patch || "longitude" in patch) {
      if ((lat === null) !== (lng === null)) notes.push("latitude and longitude should be filled in together");
      else if (typeof lat === "number" && typeof lng === "number" && (lat < 20 || lat > 27 || lng < 88 || lng > 93)) {
        notes.push("that map point is outside Bangladesh (are latitude and longitude swapped?)");
      }
    }

    if (record) {
      const version = get("version");
      if (hasVersion && version !== versionOf(record)) {
        return skip(
          "This restaurant was changed on the website after you downloaded the sheet. Download a fresh copy and redo this row.",
        );
      }
      plan.updates.push({ rowNumber, id, name, changes, patch, expectedUpdatedAt: record.updated_at });
    } else {
      if (!get("name")) return skip("A new restaurant needs a name.");
      const key = placeKey(name, typeof patch.area === "string" ? patch.area : null);
      if (existingPlaces.has(key)) {
        return skip("A restaurant with this name and area already exists. To edit it, keep its id.");
      }
      existingPlaces.add(key);
      const status = typeof patch.status === "string" ? patch.status : "approved";
      plan.creates.push({
        rowNumber,
        name,
        insert: { ...patch, status, is_approved: status === "approved", slug: slugify(name) },
      });
    }

    for (const note of notes) plan.warnings.push({ rowNumber, name, message: note });
  });

  return plan;
}
