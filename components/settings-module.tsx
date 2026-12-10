"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Cloud, Database, Github, Instagram, ShieldCheck, Video } from "lucide-react";

type Status = { supabase: boolean; github: boolean; vercel: boolean; instagram: boolean; tiktok: boolean; googleDrive: boolean };

const integrations = [
  { key: "github", name: "GitHub", detail: "قراءة المستودعات والـ Commits", icon: Github, env: "ربط OAuth / صلاحيات المستودع" },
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
    <div className="settings-core-grid"><article><Database size={20}/><strong>Supabase</strong><span>{status?.supabase ? "إعدادات قاعدة البيانات موجودة" : "بيانات الاتصال غير مكتملة"}</span><small>{status?.supabase ? "تسجيل الدخول والذاكرة والمشاريع" : "راجع متغيرات NEXT_PUBLIC_SUPABASE_*"}</small></article><article><ShieldCheck size={20}/><strong>المساعد الخارجي</strong><span>ChatGPT هو واجهة المساعدة الأساسية</span><small>لا نحتاج Gemini أو Groq أو OpenAI API داخل NOBI.</small></article></div>
    <div className="section-heading settings-section-title"><div><h2>الاتصالات الخارجية</h2><p>NOBI يحفظ البيانات وينفّذ وظائف مساحة العمل. المساعدة والتحليل هتطلبهم من ChatGPT خارج الموقع؛ اتصال MCP المخصص يتوقف على دعم حساب ChatGPT.</p></div></div>
    {error && <div className="memory-error">{error}</div>}
    <div className="settings-integrations">{integrations.map((item) => { const Icon = item.icon; const connected = status ? Boolean(status[item.key]) : false; return <article key={item.key}><div className="settings-integration-icon"><Icon size={18}/></div><div className="settings-integration-copy"><strong>{item.name}</strong><span>{item.detail}</span><small>{item.env}</small></div><span className={`settings-pill ${connected ? "configured" : ""}`}>{status ? connected ? <><CheckCircle2 size={12}/> المفتاح موجود</> : "غير مُعد" : "جارٍ الفحص"}</span></article>; })}</div>
    <div className="settings-guide"><div className="settings-guide-icon"><ShieldCheck size={18}/></div><div><strong>مبدأ التصميم الجديد</strong><p>لا يوجد نموذج AI داخلي ولا استدعاءات مدفوعة. قاعدة بيانات NOBI تظل مستقلة، والربط الخارجي لا يُفعّل إلا باتصال موثّق وآمن مع صلاحيات محدودة.</p></div></div>
  </section>;
}
