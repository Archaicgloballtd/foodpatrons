/** Minimal CSV reading and writing for the admin spreadsheet tools. */

const BOM = "﻿";

function quote(value: string): string {
  return /[",;\t\r\n]|^\s|\s$/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/**
 * Spreadsheet apps run cells that start with = or @ (and sometimes + or -) as
 * formulas, and much of this data is typed in by other people. A leading
 * apostrophe makes the cell plain text. Ordinary phone numbers and negative
 * numbers are left alone.
 */
export function protectCell(value: string): string {
  const looksLikeFormula =
    /^[=@\t\r]/.test(value) || (/^[+-]/.test(value) && !/^[+-][\d\s().,-]*$/.test(value));
  return looksLikeFormula ? `'${value}` : value;
}

export function unprotectCell(value: string): string {
  return /^'[=@+-]/.test(value) ? value.slice(1) : value;
}

export function toCsv(headers: string[], rows: string[][]): string {
  const lines = [headers, ...rows.map((row) => row.map(protectCell))].map((row) => row.map(quote).join(","));
  // The byte-order mark makes Excel read Bangla and ৳ correctly.
  return BOM + lines.join("\r\n") + "\r\n";
}

// Some regional settings make Excel save with ; instead of , so detect it.
function detectDelimiter(text: string): string {
  const counts: Record<string, number> = { ",": 0, ";": 0, "\t": 0 };
  let quoted = false;
  for (const char of text) {
    if (char === '"') quoted = !quoted;
    else if (!quoted && (char === "\n" || char === "\r")) break;
    else if (!quoted && char in counts) counts[char] += 1;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
}

export function parseCsv(input: string): string[][] {
  const text = input.startsWith(BOM) ? input.slice(1) : input;
  const delimiter = detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else quoted = false;
    } else if (char === '"' && cell === "") {
      quoted = true;
    } else if (char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}
