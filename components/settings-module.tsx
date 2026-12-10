"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Database, ShieldCheck, Sparkles } from "lucide-react";
import AiAssistant from "@/components/ai-assistant";

type Status = { supabase: boolean; gemini: boolean };

export default function SettingsModule() {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    fetch("/api/status")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "تعذر قراءة حالة الإعدادات.");
        if (mounted) setStatus({ supabase: Boolean(data.supabase), gemini: Boolean(data.gemini) });
      })
      .catch((caught) => {
        if (mounted) setError(caught instanceof Error ? caught.message : "تعذر الاتصال.");
      });
    return () => { mounted = false; };
  }, []);

  return <section className="memory-module">
    <div className="memory-heading">
      <div><div className="eyebrow"><span className="eyebrow-line"/> SETTINGS / WORKSPACE</div><h1>إعدادات NOBI</h1><p>إعدادات قليلة وواضحة، من غير خدمات أو اشتراكات مش محتاجها.</p></div>
      <div className="assistant-status"><ShieldCheck size={14}/> خصوصية أولًا</div>
    </div>
    {error && <div className="memory-error" role="alert">{error}</div>}
    <div className="settings-core-grid">
      <article><Database size={20}/><strong>قاعدة البيانات Supabase</strong><span>{status === null ? "جارٍ فحص الاتصال..." : status.supabase ? "إعداد الاتصال موجود" : "بيانات الاتصال غير مكتملة"}</span><small>{status?.supabase ? "تسجيل الدخول والمشاريع والمهام والذاكرة." : "راجع NEXT_PUBLIC_SUPABASE_URL و NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."}</small></article>
      <article><Sparkles size={20}/><strong>Gemini AI</strong><span>{status === null ? "جارٍ فحص الإعداد..." : status.gemini ? "مفتاح API موجود على السيرفر" : "محتاج تضيف مفتاح مجاني"}</span><small>الموديل الافتراضي: gemini-3.8-flash. الاستخدام خاضع لحدود الخطة المجانية.</small></article>
    </div>
    <div className="settings-guide">
      <div className="settings-guide-icon"><CheckCircle2 size={18}/></div>
      <div><strong>توصيل Gemini مجانًا</strong><p>أنشئ API key من Google AI Studio، ثم أضف GEMINI_API_KEY=مفتاحك داخل .env.local محليًا. لا تضع المفتاح في كود الواجهة أو GitHub. بعد الحفظ أعد تشغيل npm run dev. وللنسخة المنشورة أضف نفس المتغير في Vercel Environment Variables.</p><a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer">فتح Google AI Studio لإنشاء المفتاح</a></div>
    </div>
    <AiAssistant />
    <div className="settings-guide">
      <div className="settings-guide-icon"><ShieldCheck size={18}/></div>
      <div><strong>الأمان والخصوصية</strong><p>مفتاح Gemini لا يصل للمتصفح ويُستخدم من السيرفر فقط. الخطة المجانية قد تستخدم محتوى الطلبات لتحسين خدمات Google؛ لذلك لا ترسل كلمات مرور أو بيانات شخصية أو تفاصيل حساسة للعملاء. بيانات Supabase محمية بسياسات RLS.</p></div>
    </div>
  </section>;
}
