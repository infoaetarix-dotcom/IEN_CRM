import { describe, it, expect } from 'vitest';
import ExcelJS from 'exceljs';
import { parseActivityWorkbook, toDateKey } from '@/lib/activity/import';
import { safeLink, statusTone, weekdayOf } from '@/lib/activity/types';

/** A small posting plan: an unrelated first sheet, the calendar, and a dropdown-options sheet. */
async function planWorkbook(): Promise<ArrayBuffer> {
  const wb = new ExcelJS.Workbook();
  const notes = wb.addWorksheet('Notes');
  notes.addRow(['Day', 'Theme', 'Format']); // no Date/Topic — must be skipped

  const cal = wb.addWorksheet('Calendar');
  cal.addRow(['Date', 'Day', 'Theme', 'Country', 'Topic', 'Format', 'Status', 'Material due', 'Post link']);
  cal.addRow([new Date(Date.UTC(2026, 11, 14)), 'Monday', 'Brand Day', 'UK', 'Scholarships', 'Video', 'Waiting', new Date(Date.UTC(2026, 11, 10))]);
  cal.addRow(['2027-01-05', 'Tuesday', 'Premium', 'Canada', 'Study permits', 'Design', 'Posted', '', { text: 'post', hyperlink: 'https://example.com/p/1' }]);
  cal.addRow(['', '', '', '', '', '', '', '', '']); // blank
  cal.addRow(['not a date', '', '', '', 'Bad date row', '', '', '', '']);

  const opts = wb.addWorksheet('Dropdown options');
  opts.addRow(['Video', 'Brand Day', 'Waiting']);
  opts.addRow(['Design', 'Premium', 'Designing']);
  opts.addRow([null, 'Budget', 'Posted']);

  for (let r = 2; r <= 5; r++) {
    cal.getCell(`C${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: ["'Dropdown options'!$B$1:$B$3"] };
    cal.getCell(`F${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: ["'Dropdown options'!$A$1:$A$2"] };
    cal.getCell(`G${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: ["'Dropdown options'!$C$1:$C$3"] };
  }
  return (await wb.xlsx.writeBuffer()) as ArrayBuffer;
}

describe('parseActivityWorkbook', () => {
  it('reads the calendar sheet by its headers', async () => {
    const res = await parseActivityWorkbook(await planWorkbook());
    expect(res.sheetName).toBe('Calendar');
    expect(res.rows).toHaveLength(2);
    expect(res.rows[0]).toEqual({
      activity_date: '2026-12-14',
      topic: 'Scholarships',
      theme: 'Brand Day',
      country: 'UK',
      format: 'Video',
      status: 'Waiting',
      material_due: '2026-12-10',
      post_link: null,
    });
    expect(res.rows[1]!.post_link).toBe('https://example.com/p/1');
    expect(res.rows[1]!.material_due).toBeNull();
  });

  it('reports rows it could not read instead of guessing', async () => {
    const res = await parseActivityWorkbook(await planWorkbook());
    expect(res.skipped).toEqual(['Row 5: date not recognised']);
  });

  it('takes dropdown options from the file’s own lists', async () => {
    const res = await parseActivityWorkbook(await planWorkbook());
    expect(res.options.themes).toEqual(['Brand Day', 'Premium', 'Budget']);
    expect(res.options.formats).toEqual(['Video', 'Design']);
    expect(res.options.statuses).toEqual(['Waiting', 'Designing', 'Posted']);
  });

  it('rejects a file with no Date/Topic sheet', async () => {
    const wb = new ExcelJS.Workbook();
    wb.addWorksheet('Other').addRow(['Name', 'Value']);
    await expect(parseActivityWorkbook((await wb.xlsx.writeBuffer()) as ArrayBuffer)).rejects.toThrow(/Date/);
  });

  it('rejects something that is not an Excel file', async () => {
    await expect(parseActivityWorkbook(new TextEncoder().encode('hello').buffer as ArrayBuffer)).rejects.toThrow(/Excel/);
  });
});

describe('activity helpers', () => {
  it('parses typed dates and rejects impossible ones', () => {
    expect(toDateKey('14/12/2026')).toBe('2026-12-14');
    expect(toDateKey('2026-02-30')).toBeNull();
    expect(toDateKey(46005)).toBe('2025-12-14');
  });

  it('derives the weekday and colours statuses by meaning', () => {
    expect(weekdayOf('2026-12-14')).toBe('Monday');
    expect(statusTone('Posted')).toBe('done');
    expect(statusTone('Waiting for material')).toBe('waiting');
    expect(statusTone('Designing')).toBe('working');
    expect(statusTone('Ready')).toBe('ready');
  });

  it('only allows http(s) post links', () => {
    expect(safeLink('https://instagram.com/p/x')).toBe('https://instagram.com/p/x');
    expect(safeLink('javascript:alert(1)')).toBeNull();
  });
});
