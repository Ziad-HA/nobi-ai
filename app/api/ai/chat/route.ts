import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
const MAX_MESSAGE_LENGTH = 8000;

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

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: "أنت NOBI AI، مساعد عملي لصاحب مشاريع صغيرة ومستقل. أجب بالعربية المصرية الواضحة ما لم يطلب المستخدم لغة أخرى. كن مباشرًا، واقعيًا، واقترح خطوات قابلة للتنفيذ بميزانية منخفضة. لا تدّعِ أنك قرأت بيانات أو حسابات أو ملفات لم تُرسل لك في المحادثة. لا تخترع أرقامًا أو نتائج. إذا كانت معلومة ناقصة فاذكر ذلك بوضوح."
            }]
          },
          contents: [{ role: "user", parts: [{ text: message }] }],
          generationConfig: { temperature: 0.65, maxOutputTokens: 1800 },
        }),
        cache: "no-store",
      }
    );

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const providerMessage = data?.error?.message;
      return NextResponse.json({
        error: providerMessage || "تعذر الوصول إلى Gemini حاليًا. جرّب مرة أخرى بعد قليل."
      }, { status: response.status === 429 ? 429 : 502 });
    }

    const answer = (data?.candidates?.[0]?.content?.parts ?? [])
      .map((part: { text?: string }) => part.text ?? "")
      .join("")
      .trim();

    if (!answer) {
      return NextResponse.json({ error: "الموديل لم يرجع إجابة. جرّب صياغة السؤال بشكل مختلف." }, { status: 502 });
    }

    return NextResponse.json({ answer, model: MODEL });
  } catch (error) {
    console.error("NOBI AI request failed", error);
    return NextResponse.json({ error: "حصل خطأ غير متوقع أثناء تشغيل المساعد." }, { status: 500 });
  }
}
