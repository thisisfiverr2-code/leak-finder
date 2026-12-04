import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

/**
 * POST /api/upload-screenshot, FALLBACK ONLY.
 *
 * This route is only used when Bright Data could not read a coach's
 * LinkedIn profile automatically. The coach may optionally upload a
 * screenshot so the audit can still be completed. It is NOT the main
 * flow, and no login is asked for.
 *
 * Local dev: saves to /public/uploads/<timestamp>-<name>.
 * Vercel: /public is read-only at runtime and the filesystem is
 * ephemeral, the file will not persist across deploys. For
 * production, replace this with Vercel Blob or S3 (see README.md).
 * The audit itself does not depend on the file persisting: we only
 * record screenshotUploaded=true and the path in the Sheet row.
 */
export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
    }
    const f = file as File;
    if (!f.type.startsWith("image/")) {
      return NextResponse.json({ error: "Please upload an image (PNG or JPG)." }, { status: 400 });
    }
    if (f.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "Screenshot must be under 10 MB." }, { status: 400 });
    }
    const bytes = await f.arrayBuffer();
    const safeName = f.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const fileName = `${Date.now()}-${safeName}`;
    const dir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, fileName), Buffer.from(bytes));
    return NextResponse.json({ ok: true, path: `/uploads/${fileName}` });
  } catch (err) {
    console.error("[upload-screenshot] failed:", err);
    return NextResponse.json({ error: "Upload failed. You can skip and still see your audit." }, { status: 500 });
  }
}
