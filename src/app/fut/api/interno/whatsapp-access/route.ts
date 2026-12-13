import { NextResponse } from "next/server";
import { getAuthedSupabaseClient } from "@/lib/supabase-server";
import { canAccessWhatsAppInbox } from "@/lib/whatsapp-inbox-access";

export async function GET(request: Request) {
  const supabase = await getAuthedSupabaseClient(request);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return NextResponse.json({
    allowed: canAccessWhatsAppInbox({ id: user?.id, email: user?.email }),
  });
}
