import { NextResponse } from "next/server";
import { signPlayerPhotoUrl } from "@/lib/supabase-admin";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * Redirect 302 a URL firmada de player-photos.
 * Misma origen → evita imgs rotas por URL pública/caché larga en Explorar.
 */
export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const playerId = String(id ?? "").trim();
  if (!playerId || playerId.length > 80) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("players")
      .select("photo_url, is_public, is_discoverable, public_consent_at")
      .eq("id", playerId)
      .maybeSingle();

    if (error || !data?.photo_url) {
      return new NextResponse("Not found", { status: 404 });
    }

    const row = data as {
      photo_url: string;
      is_public: boolean | null;
      is_discoverable: boolean | null;
      public_consent_at: string | null;
    };

    if (!(row.is_public && row.is_discoverable && row.public_consent_at)) {
      return new NextResponse("Not found", { status: 404 });
    }

    const signed = await signPlayerPhotoUrl(row.photo_url);
    if (!signed) {
      return new NextResponse("Not found", { status: 404 });
    }

    const response = NextResponse.redirect(signed, 302);
    response.headers.set("Cache-Control", "private, max-age=300");
    return response;
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
