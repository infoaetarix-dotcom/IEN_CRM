import ExcelJS from 'exceljs';
import type { ActivityOptions } from './types';

/**
 * Reads a posting-plan spreadsheet into activity rows. Built for the
 * Calendar sheet Aetarix keeps per consultancy, but driven by header names
 * rather than positions: the first sheet whose header row has "Date" and
 * "Topic" is used, columns can be in any order, and unknown columns (e.g.
 * "Day", which is derived from the date) are ignored.
 *
 * Theme / Format / Status options come from the sheet's own dropdowns
 * (data validation lists) plus any values used in those columns, so each
 * consultancy's wording carries over without being hardcoded.
 */

export interface ImportedActivityRow {
  activity_date: string;
  topic: string;
  theme: string | null;
  country: string | null;
  format: string | null;
  status: string | null;
  material_due: string | null;
  post_link: string | null;
}

export interface ActivityImportResult {
  sheetName: string;
  rows: ImportedActivityRow[];
  options: ActivityOptions;
  /** Rows that couldn't be read, e.g. "Row 12: date not recognised". */
  skipped: string[];
}

type Field = keyof ImportedActivityRow;

const HEADER_FIELDS: Record<string, Field> = {
  date: 'activity_date',
  'post date': 'activity_date',
  publish: 'activity_date',
  topic: 'topic',
  title: 'topic',
  theme: 'theme',
  country: 'country',
  format: 'format',
  status: 'status',
  'material due': 'material_due',
  'post link': 'post_link',
  link: 'post_link',
};

const MAX_ROWS = 2000;
const LIMITS: Partial<Record<Field, number>> = {
  topic: 500,
  theme: 80,
  country: 80,
  format: 80,
  status: 80,
  post_link: 1000,
};

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
const pad = (n: number) => String(n).padStart(2, '0');

/** Plain text of any cell value: rich text, hyperlinks, formulas, dates. */
function cellText(value: ExcelJS.CellValue): string {
  if (value == null) return '';
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object') {
    if ('richText' in value) return value.richText.map((r) => r.text).join('');
    if ('hyperlink' in value) return String(value.text ?? value.hyperlink ?? '');
    if ('result' in value) return cellText(value.result as ExcelJS.CellValue);
    if ('text' in value) return String((value as { text: unknown }).text ?? '');
    return '';
  }
  return String(value);
}

/**
 * A cell as a YYYY-MM-DD date. Excel dates arrive as Date objects at UTC
 * midnight (or as serial numbers); typed text is accepted as YYYY-MM-DD or
 * day/month/year.
 */
export function toDateKey(value: ExcelJS.CellValue): string | null {
  let v: unknown = value;
  if (v && typeof v === 'object' && !(v instanceof Date) && 'result' in v) v = (v as { result: unknown }).result;
  if (v instanceof Date) {
    return Number.isNaN(v.getTime()) ? null : `${v.getUTCFullYear()}-${pad(v.getUTCMonth() + 1)}-${pad(v.getUTCDate())}`;
  }
  if (typeof v === 'number' && v > 20000 && v < 80000) {
    // Excel serial day number (1900 system).
    const d = new Date(Math.round((v - 25569) * 86400000));
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  }
  const s = cellText(v as ExcelJS.CellValue).trim();
  if (!s) return null;
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return valid(Number(m[1]), Number(m[2]), Number(m[3]));
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
  if (m) return valid(Number(m[3]), Number(m[2]), Number(m[1]));
  return null;
}

function valid(y: number, mo: number, d: number): string | null {
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return `${y}-${pad(mo)}-${pad(d)}`;
}

function columnLetters(n: number): string {
  let s = '';
  for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

function lettersToNumber(letters: string): number {
  return [...letters.toUpperCase()].reduce((acc, ch) => acc * 26 + (ch.charCodeAt(0) - 64), 0);
}

/** Whether a validation key ("C2", "C2:C41", or several, space-separated) covers this column. */
function coversColumn(key: string, col: number): boolean {
  return key.split(/\s+/).some((part) => {
    const m = /^\$?([A-Z]+)\$?\d+(?::\$?([A-Z]+)\$?\d+)?$/i.exec(part);
    if (!m) return false;
    const from = lettersToNumber(m[1]!);
    const to = m[2] ? lettersToNumber(m[2]) : from;
    return col >= Math.min(from, to) && col <= Math.max(from, to);
  });
}

/** The option list behind a dropdown: an inline "a,b,c" or a range like 'Dropdown options'!$A$1:$A$3. */
function validationOptions(wb: ExcelJS.Workbook, formula: string): string[] {
  const inline = /^"(.*)"$/.exec(formula.trim());
  if (inline) return inline[1]!.split(',').map((s) => s.trim()).filter(Boolean);

  const m = /^(?:'((?:[^']|'')+)'|([^!]+))!\$?([A-Z]+)\$?(\d+)(?::\$?([A-Z]+)\$?(\d+))?$/i.exec(formula.trim());
  if (!m) return [];
  const sheet = wb.getWorksheet((m[1] ?? m[2] ?? '').replace(/''/g, "'"));
  if (!sheet) return [];
  const c1 = lettersToNumber(m[3]!);
  const r1 = Number(m[4]);
  const c2 = m[5] ? lettersToNumber(m[5]) : c1;
  const r2 = m[6] ? Number(m[6]) : r1;
  const out: string[] = [];
  for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) {
    for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) {
      const t = cellText(sheet.getCell(r, c).value).trim();
      if (t) out.push(t);
    }
  }
  return out;
}

function dropdownFor(wb: ExcelJS.Workbook, ws: ExcelJS.Worksheet, col: number): string[] {
  const model = (ws as unknown as { dataValidations?: { model?: Record<string, { type?: string; formulae?: string[] }> } })
    .dataValidations?.model;
  if (!model) return [];
  for (const [key, rule] of Object.entries(model)) {
    if (rule?.type === 'list' && rule.formulae?.[0] && coversColumn(key, col)) {
      return validationOptions(wb, rule.formulae[0]);
    }
  }
  return [];
}

const uniq = (xs: string[]) => [...new Set(xs.map((x) => x.trim()).filter(Boolean))];

/** Find the header row (within the first 10 rows) that has Date and Topic. */
function findHeader(ws: ExcelJS.Worksheet): { row: number; columns: Map<number, Field> } | null {
  for (let r = 1; r <= Math.min(10, ws.rowCount); r++) {
    const columns = new Map<number, Field>();
    ws.getRow(r).eachCell((cell, col) => {
      const field = HEADER_FIELDS[norm(cellText(cell.value))];
      if (field && ![...columns.values()].includes(field)) columns.set(col, field);
    });
    const fields = [...columns.values()];
    if (fields.includes('activity_date') && fields.includes('topic')) return { row: r, columns };
  }
  return null;
}

export async function parseActivityWorkbook(data: ArrayBuffer | Buffer): Promise<ActivityImportResult> {
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(data as ArrayBuffer);
  } catch {
    throw new Error('That file could not be read as an Excel (.xlsx) workbook.');
  }

  for (const ws of wb.worksheets) {
    const header = findHeader(ws);
    if (!header) continue;

    const colOf = (f: Field) => [...header.columns.entries()].find(([, v]) => v === f)?.[0];
    const rows: ImportedActivityRow[] = [];
    const skipped: string[] = [];
    const seen: Record<'theme' | 'format' | 'status', string[]> = { theme: [], format: [], status: [] };

    for (let r = header.row + 1; r <= ws.rowCount && rows.length < MAX_ROWS; r++) {
      const row = ws.getRow(r);
      const get = (f: Field) => {
        const c = colOf(f);
        return c ? row.getCell(c).value : null;
      };
      const text = (f: Field) => {
        const t = cellText(get(f)).trim();
        const max = LIMITS[f];
        return t ? (max ? t.slice(0, max) : t) : null;
      };

      const topic = text('topic');
      const dateRaw = get('activity_date');
      if (!topic && !cellText(dateRaw).trim()) continue; // blank row
      const date = toDateKey(dateRaw);
      if (!topic) {
        skipped.push(`Row ${r}: no topic`);
        continue;
      }
      if (!date) {
        skipped.push(`Row ${r}: date not recognised`);
        continue;
      }

      const linkCell = get('post_link');
      const link =
        linkCell && typeof linkCell === 'object' && 'hyperlink' in linkCell
          ? String(linkCell.hyperlink).slice(0, 1000)
          : text('post_link');

      const entry: ImportedActivityRow = {
        activity_date: date,
        topic,
        theme: text('theme'),
        country: text('country'),
        format: text('format'),
        status: text('status'),
        material_due: get('material_due') ? toDateKey(get('material_due')) : null,
        post_link: link || null,
      };
      if (entry.theme) seen.theme.push(entry.theme);
      if (entry.format) seen.format.push(entry.format);
      if (entry.status) seen.status.push(entry.status);
      rows.push(entry);
    }

    const optionsFor = (f: 'theme' | 'format' | 'status') => {
      const c = colOf(f);
      return uniq([...(c ? dropdownFor(wb, ws, c) : []), ...seen[f]]).map((o) => o.slice(0, 80));
    };

    return {
      sheetName: ws.name,
      rows,
      options: { themes: optionsFor('theme'), formats: optionsFor('format'), statuses: optionsFor('status') },
      skipped,
    };
  }

  throw new Error('No sheet with "Date" and "Topic" columns was found in that file.');
}

// Exported for tests.
export const __test = { columnLetters, coversColumn };
