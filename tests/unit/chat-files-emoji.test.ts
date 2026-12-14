import { describe, it, expect } from 'vitest';
import { chatFilePrefix, safeChatFileName, isImageType, formatFileSize, CHAT_FILE_MAX_BYTES } from '@/lib/chat/files';
import { isAllowedEmoji, QUICK_REACTIONS } from '@/lib/chat/emoji';
import { buildDailyVolume } from '@/lib/leads/metrics';

describe('chat files', () => {
  it('keeps every file under its org and conversation', () => {
    expect(chatFilePrefix('org-1', 'conv-2')).toBe('org-1/conv-2/');
  });

  it('makes storage-safe names without path tricks', () => {
    expect(safeChatFileName('Offer letter (final).pdf')).toBe('Offer-letter-final-.pdf');
    expect(safeChatFileName('../../etc/passwd')).not.toContain('/');
    expect(safeChatFileName('???')).toBe('file');
  });

  it('previews only real image types inline', () => {
    expect(isImageType('image/png')).toBe(true);
    expect(isImageType('image/jpeg')).toBe(true);
    expect(isImageType('image/svg+xml')).toBe(false);
    expect(isImageType('application/pdf')).toBe(false);
    expect(isImageType(null)).toBe(false);
  });

  it('caps uploads at 10 MB and formats sizes', () => {
    expect(CHAT_FILE_MAX_BYTES).toBe(10 * 1024 * 1024);
    expect(formatFileSize(2048)).toBe('2 KB');
    expect(formatFileSize(3 * 1024 * 1024)).toBe('3.0 MB');
  });
});

describe('chat emoji', () => {
  it('allows the quick reactions and rejects arbitrary text', () => {
    for (const e of QUICK_REACTIONS) expect(isAllowedEmoji(e)).toBe(true);
    expect(isAllowedEmoji('hello')).toBe(false);
    expect(isAllowedEmoji('')).toBe(false);
  });
});

describe('buildDailyVolume', () => {
  it('counts leads per given day and ignores the rest', () => {
    const keys = ['2026-12-01', '2026-12-02'];
    const leads = [
      { id: '1', status: 'raw_lead', utm_source: 'direct', created_at: '2026-12-01T10:00:00Z' },
      { id: '2', status: 'raw_lead', utm_source: 'direct', created_at: '2026-12-01T11:00:00Z' },
      { id: '3', status: 'raw_lead', utm_source: 'direct', created_at: '2026-11-30T11:00:00Z' },
    ];
    const d = buildDailyVolume(leads, keys, 'UTC');
    expect(d.map((x) => x.value)).toEqual([2, 0]);
    expect(d.map((x) => x.key)).toEqual(keys);
  });
});
