/** Shapes shared by the team chat actions (server) and the chat UI (client). */

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string | null;
  body: string;
  created_at: string;
  attachment_path: string | null;
  attachment_name: string | null;
  attachment_size: number | null;
  attachment_type: string | null;
}

/** A file the browser already uploaded through prepareChatUpload's signed URL. */
export interface ChatAttachment {
  path: string;
  name: string;
  size: number;
  type: string;
}

export interface ChatReaction {
  message_id: string;
  profile_id: string;
  emoji: string;
}
