import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import type { TutorChild, TutorMaterial } from "@/lib/tutor-family";

export const dynamic = "force-dynamic";

const OPS_BUCKET = "mificha-ops";
const ROSTER = "families/roster.json";
const MATERIALS = "families/materials.json";

type RouteContext = { params: Promise<{ childId: string }> };

async function readOpsJson<T>(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  path: string,
): Promise<T[]> {
  const { data, error } = await admin.storage.from(OPS_BUCKET).download(path);
  if (error || !data) return [];
  try {
    const parsed = JSON.parse(await data.text()) as T[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Redirect 302 a la foto de portada de una ficha tutor visible en Explorar.
 */
export async function GET(_request: Request, context: RouteContext) {
  const { childId } = await context.params;
  const id = String(childId ?? "").trim();
  if (!id || id.length > 80) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const admin = createSupabaseAdminClient();
    const [roster, materials] = await Promise.all([
      readOpsJson<TutorChild>(admin, ROSTER),
      readOpsJson<TutorMaterial>(admin, MATERIALS),
    ]);

    const child = roster.find((row) => row.id === id && !row.merged_into_child_id);
    if (!child?.explore_opt_in) {
      return new NextResponse("Not found", { status: 404 });
    }

    const photos = materials
      .filter(
        (row) =>
          row.child_id === child.id &&
          row.guardian_user_id === child.guardian_user_id &&
          row.kind === "photo" &&
          Boolean(row.storage_path),
      )
      .sort((a, b) => Number(Boolean(b.is_cover)) - Number(Boolean(a.is_cover)));

    const cover = photos[0];
    if (!cover?.storage_path) {
      return new NextResponse("Not found", { status: 404 });
    }

    const { data, error } = await admin.storage
      .from(OPS_BUCKET)
      .createSignedUrl(cover.storage_path, 60 * 60);
    if (error || !data?.signedUrl) {
      return new NextResponse("Not found", { status: 404 });
    }

    const response = NextResponse.redirect(data.signedUrl, 302);
    response.headers.set("Cache-Control", "private, max-age=300");
    return response;
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
