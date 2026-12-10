"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Archive, BriefcaseBusiness, Pencil, Plus, Search, X, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type Project = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  category: string | null;
  metadata: { project_type?: "business" | "portfolio" | "internal" } | null;
  status: "active" | "paused" | "archived";
  color: string | null;
  created_at: string;
};

const blank = { name: "", description: "", category: "منصة / منتج", project_type: "business" as "business" | "portfolio" | "internal", status: "active" as Project["status"], color: "violet" };

export default function ProjectsModule() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectHealth, setProjectHealth] = useState<Record<string, {total:number;done:number;open:number;overdue:number}>>({});
  const [draft, setDraft] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError("");
    if (!isSupabaseConfigured()) {
      setError("بيانات ربط Supabase مش متاحة في البيئة دي.");
      setLoading(false);
      return;
    }
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      router.replace("/login?next=/");
      return;
    }
    await fetch("/api/workspace/initialize", { method: "POST" });
    const [projectResult, taskResult] = await Promise.all([
      supabase.from("projects").select("id,name,slug,description,category,metadata,status,color,created_at").is("deleted_at", null).order("created_at", { ascending: false }),
      supabase.from("tasks").select("project_id,status,due_at").is("deleted_at", null),
    ]);
    if (projectResult.error) setError(projectResult.error.message);
    else setProjects((projectResult.data ?? []) as Project[]);
    if (taskResult.error) setError(taskResult.error.message);
    else {
      const health: Record<string, {total:number;done:number;open:number;overdue:number}> = {};
      const now = Date.now();
      (taskResult.data ?? []).forEach((task) => {
        if (!task.project_id) return;
        const entry = health[task.project_id] ?? {total:0,done:0,open:0,overdue:0};
        entry.total += 1;
        if (task.status === "done") entry.done += 1;
        else {
          entry.open += 1;
          if (task.due_at && new Date(task.due_at).getTime() < now) entry.overdue += 1;
        }
        health[task.project_id] = entry;
      });
      setProjectHealth(health);
    }
    setLoading(false);
  }, [router]);

  useEffect(() => { void loadProjects(); }, [loadProjects]);

  const visible = useMemo(() => projects.filter((project) => {
    const matches = !query || `${project.name} ${project.description ?? ""} ${project.category ?? ""}`.toLowerCase().includes(query.toLowerCase());
    const type = project.metadata?.project_type ?? "business";
    return matches && (filter === "all" || project.status === filter || type === filter);
  }), [projects, query, filter]);

  function newProject() {
    setDraft(blank);
    setEditing(null);
    setShowForm(true);
    setError("");
  }

  function editProject(project: Project) {
    setDraft({ name: project.name, description: project.description ?? "", category: project.category ?? "منصة / منتج", project_type: project.metadata?.project_type ?? "business", status: project.status, color: project.color ?? "violet" });
    setEditing(project.id);
    setShowForm(true);
    setError("");
  }

  async function saveProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      setSaving(false);
      router.replace("/login");
      return;
    }
    const name = draft.name.trim();
    const slug = name.toLowerCase().normalize("NFKD").replace(/[\\u0300-\\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `project-${Date.now()}`;
    const payload = { owner_id: user.id, name, slug: editing ? projects.find((p) => p.id === editing)?.slug ?? slug : slug, description: draft.description.trim() || null, category: draft.category, metadata: { ...(editing ? projects.find((p) => p.id === editing)?.metadata : {}), project_type: draft.project_type }, status: draft.status, color: draft.color };
    const result = editing
      ? await supabase.from("projects").update(payload).eq("id", editing)
      : await supabase.from("projects").insert(payload);
    if (result.error) setError(result.error.message);
    else {
      setShowForm(false);
      setDraft(blank);
      setEditing(null);
      await loadProjects();
    }
    setSaving(false);
  }

  async function archiveProject(project: Project) {
    if (!window.confirm(`أرشفة مشروع ${project.name}؟ هتفضل معلوماته والذاكرة المرتبطة بيه محفوظة.`)) return;
    const { error: updateError } = await createClient().from("projects").update({ status: "archived" }).eq("id", project.id);
    if (updateError) setError(updateError.message);
    else await loadProjects();
  }

  const counts = {
    all: projects.length,
    active: projects.filter((p) => p.status === "active").length,
    paused: projects.filter((p) => p.status === "paused").length,
    archived: projects.filter((p) => p.status === "archived").length,
    businesses: projects.filter((p) => (p.metadata?.project_type ?? "business") === "business").length,
    portfolio: projects.filter((p) => p.metadata?.project_type === "portfolio").length,
    internal: projects.filter((p) => p.metadata?.project_type === "internal").length,
  };

  return (
    <section className="memory-module">
      <div className="memory-heading">
        <div><div className="eyebrow"><span className="eyebrow-line"/> WORKSPACE / PROJECTS</div><h1>إدارة المشاريع</h1><p>كل مشروع له بياناته وحالته، وتقدر تربط بيه معلومات الذاكرة.</p></div>
        <button className="primary-button" onClick={newProject}><Plus size={16}/> مشروع جديد</button>
      </div>
      <div className="project-metrics">
        <div><strong>{counts.businesses}</strong><span>بيزنسات</span></div>
        <div><strong>{counts.portfolio}</strong><span>بورتفوليو</span></div>
        <div><strong>{counts.internal}</strong><span>مشاريع داخلية</span></div>
        <div><strong>{counts.all}</strong><span>إجمالي المشاريع</span></div>
      </div>
      <div className="memory-toolbar">
        <label className="memory-search"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث عن مشروع..."/></label>
        <select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="تصفية المشاريع">
          <option value="all">كل التصنيفات والحالات</option><option value="business">البيزنسات</option><option value="portfolio">البورتفوليو</option><option value="internal">مشاريع داخلية</option><option value="active">نشطة</option><option value="paused">متوقفة</option><option value="archived">مؤرشفة</option>
        </select>
        <span className="memory-count">{visible.length} مشروع</span>
      </div>
      {error && <div className="memory-error" role="alert">{error}</div>}
      {showForm && <form className="memory-editor" onSubmit={saveProject}>
        <div className="memory-editor-head"><strong>{editing ? "تعديل المشروع" : "إنشاء مشروع"}</strong><button type="button" onClick={() => setShowForm(false)} aria-label="إغلاق"><X size={17}/></button></div>
        <label>اسم المشروع<input required maxLength={90} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="مثال: Da3wety"/></label>
        <label>وصف مختصر<textarea rows={3} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="المشروع بيقدم إيه؟"/></label>
        <div className="memory-editor-row">
          <label>نوع المشروع<select value={draft.project_type} onChange={(e) => setDraft({ ...draft, project_type: e.target.value as typeof draft.project_type })}><option value="business">بيزنس فعلي</option><option value="portfolio">مشروع بورتفوليو</option><option value="internal">مشروع داخلي</option></select></label>
          <label>المجال / التصنيف<input value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} placeholder="مثال: SaaS / متجر إلكتروني"/></label>
        </div>
        <label>الحالة<select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as Project["status"] })}><option value="active">نشط</option><option value="paused">متوقف مؤقتًا</option><option value="archived">مؤرشف</option></select></label>
        <div className="memory-editor-actions"><button type="button" className="memory-cancel" onClick={() => setShowForm(false)}>إلغاء</button><button className="primary-button" disabled={saving}>{saving ? "جارٍ الحفظ..." : "حفظ المشروع"}</button></div>
      </form>}
      {loading ? <div className="memory-empty">جارٍ تحميل المشاريع...</div> : visible.length === 0 ? (
        <div className="memory-empty"><BriefcaseBusiness size={30}/><strong>{projects.length ? "مفيش مشاريع مطابقة" : "لسه مفيش مشاريع محفوظة"}</strong><p>أضف أول مشروع عشان تبدأ تربط بيه قراراتك ومعلوماتك.</p><button className="primary-button" onClick={newProject}><Plus size={15}/> أضف مشروع</button></div>
      ) : <div className="project-manager-grid">{visible.map((project) => <article className="project-manager-card" key={project.id}>
        <div className="project-manager-top"><div className={`project-manager-mark ${project.color ?? "violet"}`}>{project.name.slice(0, 1).toUpperCase()}</div><span className={`project-status ${project.status === "active" ? "is-active" : ""}`}>{project.status === "active" ? "نشط" : project.status === "paused" ? "متوقف مؤقتًا" : "مؤرشف"}</span></div>
        <h3>{project.name}</h3><p>{project.description || "مفيش وصف مضاف للمشروع لسه."}</p>
        <div className="project-manager-meta"><span>{project.category ?? "عام"}</span><span>{project.metadata?.project_type === "portfolio" ? "بورتفوليو" : project.metadata?.project_type === "internal" ? "داخلي" : "بيزنس"}</span><span>أُنشئ {new Date(project.created_at).toLocaleDateString("ar-EG")}</span></div>
        <div className="project-health"><div><span>صحة المشروع</span><strong>{projectHealth[project.id]?.overdue ? "يحتاج متابعة" : projectHealth[project.id]?.total && projectHealth[project.id]?.open === 0 ? "المهام مكتملة" : "مستقر"}</strong></div><div className="project-health-track"><i style={{width:`${projectHealth[project.id]?.total ? Math.round((projectHealth[project.id].done / projectHealth[project.id].total) * 100) : 0}%`}}/></div><small>{projectHealth[project.id]?.done ?? 0} مكتملة · {projectHealth[project.id]?.open ?? 0} مفتوحة · {projectHealth[project.id]?.overdue ?? 0} متأخرة</small></div>
        <div className="memory-card-actions"><button onClick={() => editProject(project)}><Pencil size={14}/> تعديل</button>{project.status !== "archived" && <button onClick={() => void archiveProject(project)}><Archive size={14}/> أرشفة</button>}<button className="memory-delete" onClick={async()=>{if(!window.confirm("نقل المشروع لسلة المحذوفات؟"))return;const {error}=await createClient().from("projects").update({deleted_at:new Date().toISOString()}).eq("id",project.id);if(error)setError(error.message);else await loadProjects();}}><Trash2 size={14}/> حذف</button></div>
      </article>)}</div>}
    </section>
  );
}
