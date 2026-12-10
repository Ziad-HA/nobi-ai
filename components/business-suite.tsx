"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3, CheckCircle2, CircleAlert, Clapperboard,
  Download, Instagram, Lightbulb, Plus, RefreshCw, Trash2, Users
} from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import VideoCreator from "@/components/video-creator";

type Project = { id: string; name: string; metadata: Record<string, unknown> | null };
type Row = Record<string, string | number | boolean | null | undefined>;
type Section = "social" | "analytics" | "calendar" | "studio" | "crm" | "finance" | "goals" | "intelligence" | "reports";

const sectionInfo: Record<Section, { title: string; description: string; eyebrow: string }> = {
  social: { title: "حسابات التواصل", description: "إدارة حسابات Instagram وTikTok لكل بيزنس بشكل مستقل.", eyebrow: "GROWTH / ACCOUNTS" },
  analytics: { title: "تحليل النتائج", description: "تابع الأرقام الحقيقية بعد تفعيل ربط المنصات أو تسجيل بياناتها.", eyebrow: "GROWTH / ANALYTICS" },
  calendar: { title: "تقويم المحتوى", description: "خطط المنشورات ومواعيد النشر وحالة كل قطعة محتوى.", eyebrow: "GROWTH / CALENDAR" },
  studio: { title: "Content Studio", description: "نظّم الأفكار والسكريبتات والكابشنات في مكان واحد.", eyebrow: "GROWTH / STUDIO" },
  crm: { title: "العملاء المحتملون", description: "تابع العملاء ومصدر كل فرصة وخطوة المتابعة القادمة.", eyebrow: "BUSINESS / CRM" },
  finance: { title: "الإيرادات والمصروفات", description: "سجّل الحركة المالية وشوف صافي الرصيد المسجل لكل مشروع.", eyebrow: "BUSINESS / FINANCE" },
  goals: { title: "الأهداف", description: "حدد أهدافًا قابلة للقياس وتابع تقدمها.", eyebrow: "BUSINESS / GOALS" },
  intelligence: { title: "NOBI Intelligence", description: "مراجعة تشغيلية مبنية على بيانات مساحة العمل المحفوظة، بدون ادعاء وجود AI خارجي.", eyebrow: "INTELLIGENCE / INSIGHTS" },
  reports: { title: "التقارير", description: "ملخص قابل للتصدير من بياناتك المسجلة داخل NOBI.", eyebrow: "BUSINESS / REPORTS" },
};

const platforms = ["Instagram", "TikTok"] as const;

export default function BusinessSuite({ section }: { section: Section }) {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState({ title: "", details: "", platform: "Instagram", date: "", status: "idea", name: "", contact: "", source: "", stage: "new", amount: "", kind: "income", target: "", current: "", handle: "" });

  const table = section === "social" ? "social_accounts"
    : section === "analytics" ? "social_metrics"
    : section === "calendar" || section === "studio" ? "marketing_content"
    : section === "crm" ? "crm_contacts"
    : section === "finance" ? "finance_entries"
    : section === "goals" ? "business_goals" : "";

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) { setError(authError.message); setLoading(false); return; }
    if (!user) { router.replace("/login"); return; }
    const { data: projectData, error: projectError } = await supabase.from("projects").select("id,name,metadata").is("deleted_at", null).order("name");
    if (projectError) { setError(projectError.message); setLoading(false); return; }
    const businessProjects = (projectData ?? []).filter((p) => p.metadata?.project_type === "business") as Project[];
    setProjects(businessProjects);
    const selected = projectId && businessProjects.some((p) => p.id === projectId) ? projectId : businessProjects[0]?.id ?? "";
    if (selected !== projectId) setProjectId(selected);
    if (!table || !selected) { setRows([]); setLoading(false); return; }
    const { data, error: dataError } = await supabase.from(table).select("*").eq("project_id", selected).order("created_at", { ascending: false });
    if (dataError) setError(dataError.message); else setRows(data ?? []);
    setLoading(false);
  }, [router, projectId, table]);

  useEffect(() => { void load(); }, [load]);

  const selectedProject = projects.find((p) => p.id === projectId);
  const totals = useMemo(() => {
    const income = rows.filter((r) => r.entry_type === "income").reduce((n, r) => n + Number(r.amount || 0), 0);
    const expenses = rows.filter((r) => r.entry_type === "expense").reduce((n, r) => n + Number(r.amount || 0), 0);
    return { income, expenses, net: income - expenses };
  }, [rows]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!projectId || !table) return;
    setSaving(true); setError(""); setNotice("");
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.replace("/login"); setSaving(false); return; }
    let payload: Row = { owner_id: user.id, project_id: projectId };
    if (section === "social") payload = { ...payload, platform: draft.platform, handle: draft.handle.trim(), connection_status: "not_connected" };
    if (section === "calendar" || section === "studio") payload = { ...payload, platform: draft.platform, title: draft.title.trim(), body: draft.details.trim(), scheduled_at: draft.date ? new Date(draft.date).toISOString() : null, status: section === "studio" ? "idea" : draft.status, content_type: "post" };
    if (section === "crm") payload = { ...payload, full_name: draft.name.trim(), contact: draft.contact.trim(), source: draft.source.trim(), stage: draft.stage, notes: draft.details.trim() };
    if (section === "finance") payload = { ...payload, title: draft.title.trim(), amount: Number(draft.amount), entry_type: draft.kind, notes: draft.details.trim(), occurred_on: new Date().toISOString().slice(0, 10) };
    if (section === "goals") payload = { ...payload, title: draft.title.trim(), target_value: Number(draft.target), current_value: Number(draft.current || 0), unit: draft.details.trim() || "مرة" };
    const { error: insertError } = await supabase.from(table).insert(payload);
    if (insertError) setError(insertError.message);
    else { setDraft({ title: "", details: "", platform: "Instagram", date: "", status: "idea", name: "", contact: "", source: "", stage: "new", amount: "", kind: "income", target: "", current: "", handle: "" }); setNotice("اتحفظت البيانات بنجاح."); await load(); }
    setSaving(false);
  }

  async function remove(row: Row) {
    if (!window.confirm("متأكد إنك عايز تحذف السجل ده؟")) return;
    const { error: deleteError } = await createClient().from(table).delete().eq("id", row.id);
    if (deleteError) setError(deleteError.message); else await load();
  }

  function exportReport() {
    const report = { generated_at: new Date().toISOString(), project: selectedProject?.name, section, records: rows };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const link = document.createElement("a");
    link.href = url; link.download = `nobi-${section}-${selectedProject?.name ?? "workspace"}.json`; link.click(); URL.revokeObjectURL(url);
  }

  const info = sectionInfo[section];
  return <section className="memory-module business-suite">
    <div className="memory-heading"><div><div className="eyebrow"><span className="eyebrow-line"/>{info.eyebrow}</div><h1>{info.title}</h1><p>{info.description}</p></div><div className="assistant-status"><i/> مساحة عمل خاصة</div></div>
    <div className="suite-toolbar">
      <label>البيزنس<select value={projectId} onChange={(e) => setProjectId(e.target.value)}>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <button type="button" className="memory-cancel" onClick={() => void load()}><RefreshCw size={14}/> تحديث</button>
    </div>
    {error && <div className="memory-error" role="alert">{error}</div>}
    {notice && <div className="suite-notice"><CheckCircle2 size={15}/>{notice}</div>}
    {!loading && !projectId && <div className="memory-empty">مش لاقي بيزنس مربوط بحسابك. أضف مشروعًا وحدد نوعه «بيزنس» الأول.</div>}

    {section === "social" && <><div className="suite-platform-grid">{platforms.map((platform) => {
      const account = rows.find((r) => r.platform === platform);
      return <article className="suite-platform-card" key={platform}><div className="suite-platform-icon">{platform === "Instagram" ? <Instagram/> : <Clapperboard/>}</div><div className="suite-platform-copy"><strong>{platform}</strong><span>{account?.handle ? `@${account.handle}` : "لم يتم إضافة حساب"}</span><small>{account?.connection_status === "connected" ? "متصل" : "بانتظار الربط الرسمي"}</small></div><span className="suite-status pending">غير مربوط</span></article>;
    })}</div>
    <form className="suite-form" onSubmit={save}><h3><Plus size={16}/> إضافة حساب للمتابعة</h3><p>تسجيل اسم الحساب لا يربطه بالمنصة. الربط الفعلي يحتاج OAuth وصلاحيات Meta أو TikTok.</p><div className="suite-form-row"><select value={draft.platform} onChange={(e) => setDraft({ ...draft, platform: e.target.value })}>{platforms.map((p) => <option key={p}>{p}</option>)}</select><input required value={draft.handle} onChange={(e) => setDraft({ ...draft, handle: e.target.value.replace(/^@/, "") })} placeholder="اسم المستخدم بدون @" /></div><button className="primary-button" disabled={saving}>{saving ? "جارٍ الحفظ..." : "حفظ الحساب كغير مربوط"}</button></form>
    <div className="suite-info-note"><CircleAlert size={17}/><p><strong>الربط الحقيقي لسه محتاج إعداد خارجي.</strong> هنحتاج Meta Developer App وTikTok Developer App ومراجعة الصلاحيات حسب نوع الحساب. متدخلش كلمة مرور Instagram أو TikTok داخل NOBI.</p></div></>}

    {section === "analytics" && <><div className="suite-stats-grid">{["المشاهدات","الوصول","التفاعل","نمو المتابعين"].map((label) => <div className="suite-stat" key={label}><span>{label}</span><strong>—</strong><small>لا توجد بيانات منصة متصلة</small></div>)}</div><div className="suite-empty-panel"><BarChart3 size={30}/><strong>التحليلات هتظهر بعد ربط الحسابات</strong><p>مش هنعرض أرقام تجريبية على إنها نتائج حقيقية. بعد تفعيل OAuth وواجهات المنصات هنبدأ نسحب المقاييس المتاحة ونقارن أداء Instagram وTikTok.</p></div></>}

    {section === "studio" && <VideoCreator projectId={projectId} projectName={selectedProject?.name ?? ""} />}
    {section === "studio" && <div className="suite-ideas"><span>أفكار بداية سريعة</span>{[["وراء الكواليس","اعرض خطوة حقيقية من تجهيز المنتج أو الخدمة، مع توضيح المشكلة التي تحلها."],["قبل وبعد","قارن تجربة العميل قبل استخدام المنتج وبعده بدون مبالغة أو وعود غير مثبتة."],["سؤال متكرر","جاوب على سؤال بيتكرر من العملاء في فيديو قصير وباللهجة المصرية."],["قصة عميل","احكي موقفًا أو تجربة عميل بعد أخذ موافقته، وركز على النتيجة الواقعية."]].map(([title,body]) => <button type="button" key={String(title)} onClick={() => setDraft({ ...draft, title: String(title), details: String(body), platform: draft.platform })}><strong>{title}</strong><small>{body}</small></button>)}</div>}{(section === "calendar" || section === "studio") && <><form className="suite-form" onSubmit={save}><h3><Plus size={16}/>{section === "studio" ? "حفظ فكرة أو سكريبت" : "إضافة منشور للتقويم"}</h3><div className="suite-form-row"><input required value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="عنوان الفكرة أو المنشور"/><select value={draft.platform} onChange={(e) => setDraft({ ...draft, platform: e.target.value })}>{platforms.map((p) => <option key={p}>{p}</option>)}</select></div><textarea rows={4} value={draft.details} onChange={(e) => setDraft({ ...draft, details: e.target.value })} placeholder="اكتب الفكرة أو السكريبت أو الكابشن..."/>{section === "calendar" && <div className="suite-form-row"><input type="datetime-local" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })}/><select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })}><option value="idea">فكرة</option><option value="draft">مسودة</option><option value="scheduled">مجدول</option><option value="published">تم النشر</option></select></div>}<button className="primary-button" disabled={saving}>{saving ? "جارٍ الحفظ..." : "حفظ"}</button></form>
    <div className="suite-record-list">{rows.map((r) => <article key={String(r.id)}><div><strong>{r.title}</strong><small>{r.platform} · {r.status === "published" ? "تم النشر" : r.status === "scheduled" ? "مجدول" : "فكرة / مسودة"}{r.scheduled_at ? ` · ${new Date(String(r.scheduled_at)).toLocaleString("ar-EG")}` : ""}</small>{r.body && <p>{r.body}</p>}</div><button onClick={() => void remove(r)} aria-label="حذف"><Trash2 size={15}/></button></article>)}{!loading && rows.length === 0 && <div className="memory-empty">لسه مفيش محتوى محفوظ للمشروع ده.</div>}</div></>}

    {section === "crm" && <><form className="suite-form" onSubmit={save}><h3><Plus size={16}/> إضافة عميل محتمل</h3><div className="suite-form-row"><input required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="اسم العميل"/><input value={draft.contact} onChange={(e) => setDraft({ ...draft, contact: e.target.value })} placeholder="وسيلة التواصل"/></div><div className="suite-form-row"><input value={draft.source} onChange={(e) => setDraft({ ...draft, source: e.target.value })} placeholder="المصدر: Instagram / TikTok / إحالة..."/><select value={draft.stage} onChange={(e) => setDraft({ ...draft, stage: e.target.value })}><option value="new">جديد</option><option value="interested">مهتم</option><option value="negotiation">تفاوض</option><option value="won">تم البيع</option><option value="lost">لم يتم</option></select></div><textarea rows={2} value={draft.details} onChange={(e) => setDraft({ ...draft, details: e.target.value })} placeholder="ملاحظات أو الخطوة القادمة"/><button className="primary-button" disabled={saving}>{saving ? "جارٍ الحفظ..." : "إضافة العميل"}</button></form><div className="suite-record-list">{rows.map((r) => <article key={String(r.id)}><div><strong>{r.full_name}</strong><small>{r.contact || "بدون وسيلة تواصل"} · {r.source || "مصدر غير محدد"} · {({new:"جديد",interested:"مهتم",negotiation:"تفاوض",won:"تم البيع",lost:"لم يتم"} as Record<string,string>)[String(r.stage)] ?? r.stage}</small>{r.notes && <p>{r.notes}</p>}</div><button onClick={() => void remove(r)} aria-label="حذف"><Trash2 size={15}/></button></article>)}{!loading && rows.length === 0 && <div className="memory-empty">سجل أول عميل محتمل.</div>}</div></>}

    {section === "finance" && <><div className="suite-stats-grid"><div className="suite-stat"><span>الإيرادات المسجلة</span><strong>{totals.income.toLocaleString("en-US")} EGP</strong></div><div className="suite-stat"><span>المصروفات المسجلة</span><strong>{totals.expenses.toLocaleString("en-US")} EGP</strong></div><div className="suite-stat"><span>الصافي المسجل</span><strong>{totals.net.toLocaleString("en-US")} EGP</strong></div></div><form className="suite-form" onSubmit={save}><h3><Plus size={16}/> تسجيل حركة مالية</h3><div className="suite-form-row"><input required value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="وصف الحركة"/><input required type="number" min="0.01" step="0.01" value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: e.target.value })} placeholder="المبلغ بالجنيه"/></div><div className="suite-form-row"><select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })}><option value="income">إيراد</option><option value="expense">مصروف</option></select><input value={draft.details} onChange={(e) => setDraft({ ...draft, details: e.target.value })} placeholder="ملاحظات"/></div><button className="primary-button" disabled={saving}>{saving ? "جارٍ الحفظ..." : "حفظ الحركة"}</button></form><RecordList rows={rows} remove={remove} loading={loading} empty="لسه مفيش حركات مالية مسجلة."/></>}

    {section === "goals" && <><form className="suite-form" onSubmit={save}><h3><Plus size={16}/> إنشاء هدف</h3><input required value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="مثال: 20 طلب جديد"/><div className="suite-form-row"><input required type="number" min="1" value={draft.target} onChange={(e) => setDraft({ ...draft, target: e.target.value })} placeholder="القيمة المستهدفة"/><input type="number" min="0" value={draft.current} onChange={(e) => setDraft({ ...draft, current: e.target.value })} placeholder="القيمة الحالية"/></div><input value={draft.details} onChange={(e) => setDraft({ ...draft, details: e.target.value })} placeholder="وحدة القياس: طلب / جنيه / متابع..."/><button className="primary-button" disabled={saving}>{saving ? "جارٍ الحفظ..." : "حفظ الهدف"}</button></form><div className="suite-record-list">{rows.map((r) => { const percent = Math.min(100, Math.round(Number(r.current_value) / Math.max(1, Number(r.target_value)) * 100)); return <article key={String(r.id)}><div className="suite-goal"><strong>{r.title}</strong><small>{r.current_value} / {r.target_value} {r.unit}</small><div className="project-health-track"><i style={{ width: percent + "%" }}/></div></div><button onClick={() => void remove(r)} aria-label="حذف"><Trash2 size={15}/></button></article>; })}{!loading && rows.length === 0 && <div className="memory-empty">حدد أول هدف للمشروع.</div>}</div></>}

    {section === "intelligence" && <IntelligencePanel project={selectedProject} />}
    {section === "reports" && <div className="suite-form"><h3><Download size={16}/> تقرير بيانات المشروع</h3><p>تصدير السجلات المسجلة في القسم الحالي بصيغة JSON للاحتفاظ بها أو تحليلها.</p><button className="primary-button" onClick={exportReport}>تصدير البيانات الحالية</button><div className="suite-info-note"><Lightbulb size={17}/><p>التقارير المجمعة عبر الأقسام هتتوسع بعد استقرار البيانات وربط المنصات. التصدير الحالي يضم سجلات القسم المختار فقط.</p></div></div>}
  </section>;
}

function RecordList({ rows, remove, loading, empty }: { rows: Row[]; remove: (row: Row) => void; loading: boolean; empty: string }) {
  return <div className="suite-record-list">{rows.map((r) => <article key={String(r.id)}><div><strong>{r.title}</strong><small>{r.entry_type === "income" ? "إيراد" : "مصروف"} · {Number(r.amount).toLocaleString("en-US")} EGP · {r.occurred_on}</small>{r.notes && <p>{r.notes}</p>}</div><button onClick={() => void remove(r)} aria-label="حذف"><Trash2 size={15}/></button></article>)}{!loading && rows.length === 0 && <div className="memory-empty">{empty}</div>}</div>;
}

function IntelligencePanel({ project }: { project?: Project }) {
  const [tasks, setTasks] = useState<Row[]>([]);
  const [content, setContent] = useState<Row[]>([]);
  const [leads, setLeads] = useState<Row[]>([]);
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    let alive = true;
    async function run() {
      const supabase = createClient();
      const [t, c, l] = await Promise.all([
        supabase.from("tasks").select("id,title,status,due_at").is("deleted_at", null).neq("status", "done"),
        project ? supabase.from("marketing_content").select("id,title,status,scheduled_at").eq("project_id", project.id) : Promise.resolve({ data: [] as Row[] }),
        project ? supabase.from("crm_contacts").select("id,full_name,stage").eq("project_id", project.id) : Promise.resolve({ data: [] as Row[] }),
      ]);
      if (alive) { setTasks(t.data ?? []); setContent(c.data ?? []); setLeads(l.data ?? []); setBusy(false); }
    }
    void run(); return () => { alive = false; };
  }, [project]);
  const overdue = tasks.filter((t) => t.due_at && new Date(String(t.due_at)) < new Date()).length;
  const ideas = content.filter((c) => c.status === "idea" || c.status === "draft").length;
  const newLeads = leads.filter((l) => l.stage === "new" || l.stage === "interested").length;
  return <div className="suite-insights">{busy ? <div className="memory-empty">جارٍ تحليل البيانات المسجلة...</div> : <>
    <article><CircleAlert size={18}/><div><strong>{overdue ? `${overdue} مهمة متأخرة تحتاج مراجعة` : "لا توجد مهام متأخرة مسجلة"}</strong><p>مبني على مواعيد المهام وحالتها داخل مساحة العمل.</p></div></article>
    <article><Clapperboard size={18}/><div><strong>{ideas} فكرة أو مسودة محتوى غير منشورة</strong><p>{ideas ? "راجع الأفكار وحدد ما يستحق التحويل إلى منشور مجدول." : "أضف أفكارًا إلى Content Studio لبناء خطة محتوى."}</p></div></article>
    <article><Users size={18}/><div><strong>{newLeads} عميل محتمل في مراحل المتابعة</strong><p>راجع العملاء الجدد والمهتمين وحدد خطوة متابعة واضحة.</p></div></article>
    <div className="suite-info-note"><Lightbulb size={17}/><p>دي قواعد وملاحظات تشغيلية مبنية على بياناتك الحالية، وليست توصيات مولدة بواسطة نموذج AI أو تحليلًا لبيانات Instagram/TikTok غير المتصلة.</p></div>
  </>}</div>;
}
