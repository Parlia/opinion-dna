import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/auth/rate-limit";
import { isHeardFromAnswer, shouldAskHeardFrom } from "@/lib/heard-from";

export const dynamic = "force-dynamic";

function record(admin: SupabaseClient, userId: string, answer: string, via: "asked" | "invite") {
  // app_metadata is merged by key, so provider details are left alone.
  return admin.auth.admin.updateUserById(userId, {
    app_metadata: { heard_from: { answer, via, at: new Date().toISOString() } },
  });
}

/**
 * GET /api/heard-from -> { ask: boolean }
 * People who came through an invite aren't asked: we already know.
 */
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!shouldAskHeardFrom(user)) return NextResponse.json({ ask: false });

  const admin = createAdminClient();
  const { data: invites } = await admin
    .from("invites")
    .select("id")
    .eq("to_user_id", user.id)
    .eq("status", "accepted")
    .limit(1);
  if (invites && invites.length > 0) {
    const { error } = await record(admin, user.id, "friend", "invite");
    if (error) console.error("heard-from: failed to record invite", error.message);
    return NextResponse.json({ ask: false });
  }
  return NextResponse.json({ ask: true });
}

/** POST /api/heard-from, body { answer }. The first answer stands. */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const limited = rateLimit(`heard-from:${user.id}`);
  if (limited) return limited;

  const body = await request.json().catch(() => null);
  if (!isHeardFromAnswer(body?.answer)) {
    return NextResponse.json({ error: "Unknown answer" }, { status: 400 });
  }
  if (!shouldAskHeardFrom(user)) return NextResponse.json({ ok: true, already: true });

  const { error } = await record(createAdminClient(), user.id, body.answer, "asked");
  if (error) {
    console.error("heard-from: failed to record answer", error.message);
    return NextResponse.json({ error: "Failed to save" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
