import { NextResponse, type NextRequest } from 'next/server';
import { requireUser } from '@/lib/auth/guards';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { CHAT_FILES_BUCKET, chatFilePrefix } from '@/lib/chat/files';

export const dynamic = 'force-dynamic';

// A team chat attachment, by message id. The message row is read under RLS
// first — only members of that conversation (with the module on) get it —
// and only then does the service role sign a short-lived URL, because the
// bucket has no storage policies (0054_team_chat_files_reactions.sql).
// ?download=1 saves the file under its original name; without it the URL
// opens inline, which is how image previews in the thread load.
const SIGNED_URL_TTL_SECONDS = 60;

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;

  const { data: msg } = await (await createClient())
    .from('chat_messages')
    .select('organization_id, conversation_id, attachment_path, attachment_name')
    .eq('id', id)
    .maybeSingle();
  if (!msg?.attachment_path) return new Response('Not found', { status: 404 });
  // The database CHECK already guarantees this; checked again before signing.
  if (!msg.attachment_path.startsWith(chatFilePrefix(msg.organization_id, msg.conversation_id))) {
    return new Response('Not found', { status: 404 });
  }

  const download = request.nextUrl.searchParams.get('download') === '1';
  const { data, error } = await createServiceClient()
    .storage.from(CHAT_FILES_BUCKET)
    .createSignedUrl(
      msg.attachment_path,
      SIGNED_URL_TTL_SECONDS,
      download ? { download: msg.attachment_name ?? true } : undefined,
    );
  if (error || !data) return new Response('Could not access this file.', { status: 500 });

  return NextResponse.redirect(data.signedUrl);
}
