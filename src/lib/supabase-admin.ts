import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type MediaBucket = "player-photos" | "player-videos" | "academy-logos";

let serviceClient: SupabaseClient | null = null;

export function createSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("Missing Supabase service role environment variables.");
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getServiceSupabase() {
  if (serviceClient) return serviceClient;

  try {
    serviceClient = createSupabaseAdminClient();
    return serviceClient;
  } catch {
    return null;
  }
}

export function extractStoragePath(publicUrl: string, bucket: MediaBucket): string | null {
  const markers = [
    `/storage/v1/object/public/${bucket}/`,
    `/storage/v1/object/sign/${bucket}/`,
    `/storage/v1/object/authenticated/${bucket}/`,
    `/storage/v1/object/${bucket}/`,
  ];

  for (const marker of markers) {
    const index = publicUrl.indexOf(marker);
    if (index === -1) continue;

    return decodeURIComponent(
      publicUrl.slice(index + marker.length).split("?")[0],
    );
  }

  return null;
}

async function createSignedUrlWithRetry(
  supabase: SupabaseClient,
  bucket: MediaBucket,
  path: string,
  expiresInSeconds: number,
) {
  let lastError: string | null = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(path, expiresInSeconds);
    if (data?.signedUrl) return data.signedUrl;
    lastError = error?.message ?? "sign_failed";
    // 429 / transient: breve espera y reintento.
    await new Promise((resolve) => setTimeout(resolve, 150 * (attempt + 1)));
  }
  if (lastError) {
    console.warn(`[storage] sign failed ${bucket}/${path}: ${lastError}`);
  }
  return null;
}

export async function signMediaUrlIfNeeded(
  publicUrl: string | null,
  bucket: MediaBucket,
  /** 6h: el directorio se revalida ~60s; evita imgs rotas si el HTML se cachea un rato. */
  expiresInSeconds = 60 * 60 * 6,
): Promise<string | null> {
  if (!publicUrl) return null;

  const supabase = getServiceSupabase();
  const path = extractStoragePath(publicUrl, bucket);

  // URL de Storage reconocida: el bucket player-photos es privado.
  // La URL /object/public/... responde 400; nunca la devolvemos al cliente.
  if (path) {
    if (!supabase) return null;
    return createSignedUrlWithRetry(supabase, bucket, path, expiresInSeconds);
  }

  // Path crudo (sin host) guardado a veces en DB.
  if (!publicUrl.startsWith("http") && !publicUrl.startsWith("/")) {
    if (!supabase) return null;
    return createSignedUrlWithRetry(
      supabase,
      bucket,
      publicUrl.replace(/^\//, ""),
      expiresInSeconds,
    );
  }

  // CDN / externo: dejar pasar.
  return publicUrl;
}

export async function signPlayerPhotoUrl(photoUrl: string | null) {
  return signMediaUrlIfNeeded(photoUrl, "player-photos");
}

export async function signPlayerVideoUrl(videoUrl: string | null) {
  return signMediaUrlIfNeeded(videoUrl, "player-videos");
}
