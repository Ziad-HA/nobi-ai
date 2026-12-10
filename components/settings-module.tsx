"use client";

import { useEffect, useState } from "react";
import { Bot, CheckCircle2, Cloud, Database, Github, Instagram, KeyRound, ShieldCheck, Video, Zap } from "lucide-react";

type Status = { supabase: boolean; ai: boolean; gemini: boolean; groq: boolean; github: boolean; vercel: boolean; instagram: boolean; tiktok: boolean; googleDrive: boolean; model: string; activeProvider: string | null };

const integrations = [
  { key: "gemini", name: "Google Gemini", detail: "محرك احتياطي مجاني؛ راجع سياسة استخدام البيانات قبل إرسال الذاكرة", icon: Bot, env: "GEMINI_API_KEY" },
  { key: "groq", name: "Groq", detail: "المحرك الأول؛ لا يحتفظ بطلبات الاستدلال افتراضيًا وفق سياسة Groq", icon: Zap, env: "GROQ_API_KEY" },
  { key: "github", name: "GitHub", detail: "قراءة المستودعات والـ Commits", icon: Github, env: "GITHUB_TOKEN" },
  { key: "vercel", name: "Vercel", detail: "حالة النشر والـ Deployments", icon: Cloud, env: "VERCEL_TOKEN" },
  { key: "instagram", name: "Instagram / Meta", detail: "إحصائيات الحساب وإدارة المحتوى", icon: Instagram, env: "META_ACCESS_TOKEN" },
  { key: "tiktok", name: "TikTok", detail: "إحصائيات وجدولة المحتوى", icon: Video, env: "TIKTOK_CLIENT_KEY + TIKTOK_CLIENT_SECRET" },
  { key: "googleDrive", name: "Google Drive", detail: "الوصول للملفات والمستندات", icon: Database, env: "GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET" },
] as const;

export default function SettingsModule() {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/status").then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تعذر قراءة حالة الإعدادات.");
      setStatus(data);
    }).catch((err) => setError(err instanceof Error ? err.message : "تعذر الاتصال."));
  }, []);
  return <section className="memory-module">
    <div className="memory-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> SYSTEM / SETTINGS</div><h1>إعدادات NOBI</h1><p>حالة الخدمات ومفاتيح الربط. المفاتيح لا تظهر داخل الواجهة ولا يتم حفظها في المتصفح.</p></div><div className="assistant-status"><ShieldCheck size={14}/> إعداد آمن</div></div>
    <div className="settings-core-grid"><article><Database size={20}/><strong>Supabase</strong><span>{status?.supabase ? "إعدادات قاعدة البيانات موجودة" : "بيانات الاتصال غير مكتملة"}</span><small>{status?.supabase ? "تسجيل الدخول والذاكرة والمشاريع" : "راجع متغيرات NEXT_PUBLIC_SUPABASE_*"}</small></article><article><Bot size={20}/><strong>محرك NOBI AI</strong><span>{status?.ai ? `متصل عبر ${status.activeProvider} (مع احتياطي مجاني)` : "أضف مفتاح Gemini أو Groq"}</span><small>{status?.ai ? `النموذج: ${status.model}` : "لا يحتاج OpenAI API"}</small></article></div>
    <div className="section-heading settings-section-title"><div><h2>محركات الذكاء الاصطناعي</h2><p>يجرّب NOBI Groq أولًا ثم Gemini عند فشل الطلب. حدود المجاني تختلف حسب الحساب والموديل؛ بيانات Gemini في الطبقة المجانية قد تُستخدم لتحسين منتجات Google.</p></div></div>
    {error && <div className="memory-error">{error}</div>}
    <div className="settings-integrations">{integrations.map((item) => { const Icon = item.icon; const connected = status ? Boolean(status[item.key]) : false; return <article key={item.key}><div className="settings-integration-icon"><Icon size={18}/></div><div className="settings-integration-copy"><strong>{item.name}</strong><span>{item.detail}</span><small>{item.env}</small></div><span className={`settings-pill ${connected ? "configured" : ""}`}>{status ? connected ? <><CheckCircle2 size={12}/> المفتاح موجود</> : "غير مُعد" : "جارٍ الفحص"}</span></article>; })}</div>
    <div className="settings-guide"><div className="settings-guide-icon"><KeyRound size={18}/></div><div><strong>إضافة مفاتيح مجانية بأمان</strong><p>أضف GROQ_API_KEY وGEMINI_API_KEY في Vercel → Settings → Environment Variables، على Preview أولًا. استخدم الحسابات/الخطط المجانية فقط، ولا تفعّل فوترة مدفوعة. لا تضع أي مفتاح داخل كود الواجهة أو ملفات GitHub.</p><p>OpenAI لم يعد مطلوبًا لتشغيل مساعد NOBI.</p></div></div>
  </section>;
}
