/**
 * Team chat attachments (0054_team_chat_files_reactions.sql). Shared by the
 * server actions, the download route and the composer, so the size limit
 * and path rules live in one place. The database enforces both again.
 */

export const CHAT_FILES_BUCKET = 'chat-files';

/** 10 MB — same as student documents; the bucket and a CHECK cap it too. */
export const CHAT_FILE_MAX_BYTES = 10 * 1024 * 1024;

/** Every chat file lives under its own org and conversation. */
export function chatFilePrefix(organizationId: string, conversationId: string): string {
  return `${organizationId}/${conversationId}/`;
}

/** Storage keys allow a limited character set; the original name is kept on the message. */
export function safeChatFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9.\-_]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120) || 'file';
}

export function isImageType(type: string | null | undefined): boolean {
  return !!type && /^image\/(png|jpe?g|gif|webp|avif|bmp)$/i.test(type);
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
