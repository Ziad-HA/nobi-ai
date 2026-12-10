import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "سجّل الدخول أولًا." }, { status: 401 });
  const gemini = Boolean(process.env.GEMINI_API_KEY);
  const groq = Boolean(process.env.GROQ_API_KEY);
  return NextResponse.json({
    supabase: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
    ai: gemini || groq,
    gemini,
    groq,
    github: Boolean(process.env.GITHUB_TOKEN),
    vercel: Boolean(process.env.VERCEL_TOKEN),
    instagram: Boolean(process.env.META_ACCESS_TOKEN),
    tiktok: Boolean(process.env.TIKTOK_CLIENT_KEY && process.env.TIKTOK_CLIENT_SECRET),
    googleDrive: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    model: gemini ? (process.env.GEMINI_MODEL || "gemini-3.1-flash-lite") : groq ? (process.env.GROQ_MODEL || "openai/gpt-oss-20b") : "غير مضبوط",
    activeProvider: gemini ? "Gemini" : groq ? "Groq" : null,
  });
}
