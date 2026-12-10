import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PRIMARY_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
const FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || "gemini-3.5-flash-lite";
const MAX_MESSAGE_LENGTH = 8000;

const systemPrompt = "أنت NOBI AI، مساعد عملي لصاحب مشاريع صغيرة ومستقل. أجب بالعربية المصرية الواضحة ما لم يطلب المستخدم لغة أخرى. كن مباشرًا، واقعيًا، واقترح خطوات قابلة للتنفيذ بميزانية منخفضة. لا تدّعِ أنك قرأت بيانات أو حسابات أو ملفات لم تُرسل لك في المحادثة. لا تخترع أرقامًا أو نتائج. إذا كانت معلومة ناقصة فاذكر ذلك بوضوح.";

async function generate(model: string, apiKey: string, message: string) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: message }] }],
        generationConfig: { temperature: 0.65, maxOutputTokens: 1800 },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(45000),
    }
  );

  const data = await response.json().catch(() => ({}));
  return { response, data };
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "سجّل الدخول لاستخدام مساعد NOBI." }, { status: 401 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        error: "مفتاح Gemini غير موجود. أضف GEMINI_API_KEY إلى ملف .env.local ثم أعد تشغيل الموقع."
      }, { status: 503 });
    }

    const payload = await request.json().catch(() => null);
    const message = typeof payload?.message === "string" ? payload.message.trim() : "";
    if (!message) return NextResponse.json({ error: "اكتب رسالة الأول." }, { status: 400 });
    if (message.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json({ error: "الرسالة طويلة جدًا. الحد الأقصى 8000 حرف." }, { status: 413 });
    }

    const first = await generate(PRIMARY_MODEL, apiKey, message);
    let result = first;
    let usedModel = PRIMARY_MODEL;

    // Only fail over on provider capacity errors; do not retry quota/auth/configuration errors.
    if (first.response.status === 503 && FALLBACK_MODEL !== PRIMARY_MODEL) {
      const fallback = await generate(FALLBACK_MODEL, apiKey, message);
      result = fallback;
      usedModel = FALLBACK_MODEL;
    }

    if (!result.response.ok) {
      const providerMessage = result.data?.error?.message;
      const status = [400, 401, 403, 404, 429, 503].includes(result.response.status)
        ? result.response.status
        : 502;
      return NextResponse.json({
        error: providerMessage || "تعذر الوصول إلى Gemini حاليًا. جرّب مرة أخرى بعد قليل.",
        providerStatus: result.response.status,
        model: usedModel,
      }, { status });
    }

    const answer = (result.data?.candidates?.[0]?.content?.parts ?? [])
      .map((part: { text?: string }) => part.text ?? "")
      .join("")
      .trim();

    if (!answer) {
      return NextResponse.json({ error: "الموديل لم يرجع إجابة. جرّب صياغة السؤال بشكل مختلف.", model: usedModel }, { status: 502 });
    }

    return NextResponse.json({ answer, model: usedModel });
  } catch (error) {
    console.error("NOBI AI request failed", error);
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return NextResponse.json({
      error: timedOut ? "Gemini اتأخر في الرد. جرّب تاني بعد دقيقة." : "حصل خطأ غير متوقع أثناء تشغيل المساعد."
    }, { status: timedOut ? 504 : 500 });
  }
}
