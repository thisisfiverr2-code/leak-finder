import { NextResponse } from "next/server";
import { fetchYouTubeRank } from "@/lib/youtube";

/**
 * POST /api/youtube-rank
 * Body: { url: string }, the coach's YouTube channel URL.
 * Returns the live rank (subscribers, views, videos, last upload)
 * so the YouTube step can show a preview before the full audit runs.
 * Never requires a key to respond, without YOUTUBE_API_KEY / Bright
 * Data it returns fetched:false with a plain-English note.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { url?: string };
    if (!body.url || !body.url.trim()) {
      return NextResponse.json({ error: "Please paste a YouTube channel link." }, { status: 400 });
    }
    const rank = await fetchYouTubeRank(body.url.trim());
    return NextResponse.json({ rank });
  } catch (err) {
    console.error("[youtube-rank] failed:", err);
    return NextResponse.json({ error: "Could not check your YouTube rank right now." }, { status: 500 });
  }
}
