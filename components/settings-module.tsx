"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Database, ShieldCheck } from "lucide-react";

type Status = { supabase: boolean };

export default function SettingsModule() {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    fetch("/api/status")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "تعذر قراءة حالة الإعدادات.");
        if (mounted) setStatus({ supabase: Boolean(data.supabase) });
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
      <article><ShieldCheck size={20}/><strong>المساعد والذكاء الاصطناعي</strong><span>لا يوجد نموذج مدفوع داخل الموقع</span><small>تستخدم ChatGPT بشكل منفصل عند الحاجة. لا نرسل بياناتك إلى مزود AI من داخل NOBI.</small></article>
    </div>
    <div className="settings-guide">
      <div className="settings-guide-icon"><CheckCircle2 size={18}/></div>
      <div><strong>إعداد بسيط وآمن</strong><p>بيانات كل مستخدم محمية بسياسات RLS في Supabase. احتفظ بمفاتيح Supabase السرية خارج المتصفح، ولا ترفع ملف .env.local إلى GitHub.</p></div>
    </div>
  </section>;
}
