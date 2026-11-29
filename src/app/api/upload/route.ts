import { NextRequest, NextResponse } from "next/server";
import { apiLimiter } from "@/lib/rate-limiter";
import { validateUploadedFile } from "@/lib/file-validation";
import { resolveUserId } from "@/lib/resolve-user";
import { isR2Configured, r2PublicUrl, r2Put } from "@/lib/r2";
import { getSupabaseAdmin } from "@/lib/supabase";
import crypto from "crypto";

export const runtime = "nodejs";

// Stays below the common serverless request-body ceiling (4.5 MB) so a
// multipart image plus headers cannot be rejected before it reaches us.
const MAX_SIZE = 4 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const BUCKET = "profiles";

export async function POST(req: NextRequest) {
  const rateCheck = await apiLimiter.middleware(req);
  if (rateCheck) return rateCheck;

  try {
    // Accepts both the web session cookie and the APK's Bearer token.
    const userId = await resolveUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const contentLength = Number(req.headers.get("content-length") || 0);
    if (contentLength > MAX_SIZE + 256 * 1024) {
      return NextResponse.json({ error: "Image must be under 4MB" }, { status: 413 });
    }

    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return NextResponse.json({ error: "Invalid multipart body" }, { status: 400 });
    }

    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const validated = await validateUploadedFile(file, ALLOWED, MAX_SIZE, "Image");
    if (!validated.ok) {
      return NextResponse.json(
        { error: validated.error === "Image is too large" ? "Image must be under 4MB" : validated.error },
        { status: 400 }
      );
    }

    const name = `${Date.now()}-${crypto.randomUUID()}.${validated.extension}`;
    const key = `uploads/${userId}/${name}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    if (isR2Configured()) {
      await r2Put(key, buffer, validated.mimeType);
      return NextResponse.json({ url: r2PublicUrl(key) }, { status: 201 });
    }

    // Serverless filesystems are read-only and non-persistent, so never write
    // into public/uploads here. Use the same durable buckets as blog uploads.
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error("[/api/upload] No durable image storage is configured");
      return NextResponse.json({ error: "Image storage is unavailable" }, { status: 503 });
    }

    const supabase = getSupabaseAdmin();
    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(key, new Blob([buffer], { type: validated.mimeType }), {
        upsert: false,
        contentType: validated.mimeType,
        cacheControl: "max-age=31536000, immutable",
      });

    if (uploadError) {
      console.error("[/api/upload] Supabase error:", uploadError);
      return NextResponse.json({ error: "Image upload failed" }, { status: 500 });
    }

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(key);
    const url = data?.publicUrl;
    if (!url) {
      return NextResponse.json({ error: "Image upload failed" }, { status: 500 });
    }
    return NextResponse.json({ url }, { status: 201 });
  } catch (error) {
    console.error("[/api/upload] error:", error);
    return NextResponse.json({ error: "Image upload failed" }, { status: 500 });
  }
}
