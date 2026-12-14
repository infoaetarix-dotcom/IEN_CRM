/**
 * Emoji offered in team chat — the composer's picker and message reactions.
 * A fixed list rather than a picker library: it covers everyday office chat
 * without adding a large dependency, and it doubles as the allow-list the
 * server checks reactions against (so a reaction is always a real emoji,
 * never arbitrary text).
 */

/** One tap under a message, WhatsApp-style. */
export const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'] as const;

export const EMOJI_GROUPS: { label: string; emoji: string[] }[] = [
  {
    label: 'Smileys',
    emoji: [
      '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '😉',
      '😍', '🥰', '😘', '😋', '😜', '🤪', '🤗', '🤭', '🤔', '🤨', '😐', '😑',
      '😶', '🙄', '😏', '😬', '😌', '😴', '😷', '🤒', '🥳', '😎', '🤓', '😕',
      '😟', '🙁', '😮', '😯', '😲', '😳', '🥺', '😢', '😭', '😤', '😡', '🤯',
    ],
  },
  {
    label: 'Gestures',
    emoji: [
      '👍', '👎', '👌', '✌️', '🤞', '🤝', '👏', '🙌', '👋', '🙏', '💪', '👀',
      '✍️', '🫡', '🤷', '🤦',
    ],
  },
  {
    label: 'Hearts & symbols',
    emoji: [
      '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '💯', '✅', '❌', '⚠️',
      '❗', '❓', '⭐', '🔥', '✨', '🎉', '🎊', '💡', '📌', '⏰', '🚀', '🏆',
    ],
  },
  {
    label: 'Work & study',
    emoji: [
      '📄', '📎', '📁', '📝', '📅', '📞', '📧', '💼', '💰', '💳', '🎓', '📚',
      '✈️', '🌍', '🏫', '🛂', '☕', '🍕',
    ],
  },
];

const ALLOWED = new Set<string>([...QUICK_REACTIONS, ...EMOJI_GROUPS.flatMap((g) => g.emoji)]);

export function isAllowedEmoji(value: string): boolean {
  return ALLOWED.has(value);
}
