"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Archive, Brain, Pencil, Pin, Plus, Search, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type MemoryItem = {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
  project_id: string | null;
};

const emptyDraft = { title: "", content: "", category: "general", tags: "", project_id: "" };

export default function MemoryModule() {
  const router = useRouter();
  const [items, setItems] = useState<MemoryItem[]>([]);
  const [projects, setProjects] = useState<{ id: string; name: string; projectType: "business" | "portfolio" | "internal" }[]>([]);
  const [draft, setDraft] = useState(emptyDraft);
  const [editing, setEditing] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);

  const loadMemories = useCallback(async () => {
    setLoading(true);
    setError("");
    if (!isSupabaseConfigured()) {
      setError("لسه بيانات ربط Supabase مش متضافة. أضف متغيرات البيئة أولًا.");
      setLoading(false);
      return;
    }
    const supabase = createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      router.replace("/login?next=/");
      return;
    }
    const { data: projectData, error: projectError } = await supabase.from("projects").select("id,name,metadata").is("deleted_at", null).neq("status", "archived").order("name");
    if (projectError) setError(projectError.message);
    else setProjects((projectData ?? []).map((project) => ({ id: project.id, name: project.name, projectType: project.metadata?.project_type === "portfolio" ? "portfolio" : project.metadata?.project_type === "internal" ? "internal" : "business" })));
    const { data, error: queryError } = await supabase
      .from("memory_items")
      .select("id,title,content,category,tags,is_pinned,created_at,updated_at,project_id")
      .is("archived_at", null)
      .is("deleted_at", null)
      .order("is_pinned", { ascending: false })
      .order("updated_at", { ascending: false });
    if (queryError) setError(queryError.message);
    else setItems((data ?? []) as MemoryItem[]);
    setLoading(false);
  }, [router]);

  useEffect(() => { void loadMemories(); }, [loadMemories]);

  const visibleItems = useMemo(() => items.filter((item) => {
    const matchesQuery = !query || `${item.title} ${item.content} ${item.tags.join(" ")}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (category === "all" || item.category === category);
  }), [items, query, category]);

  function startNew() {
    setDraft(emptyDraft);
    setEditing(null);
    setShowForm(true);
    setError("");
  }

  function startEdit(item: MemoryItem) {
    setDraft({ title: item.title, content: item.content, category: item.category, tags: item.tags.join(", "), project_id: item.project_id ?? "" });
    setEditing(item.id);
    setShowForm(true);
    setError("");
  }

  async function saveMemory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.replace("/login");
      return;
    }
    const payload = {
      owner_id: user.id,
      title: draft.title.trim(),
      content: draft.content.trim(),
      category: draft.category,
      project_id: draft.project_id || null,
      source_type: "manual",
      tags: draft.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
    };
    if (!editing) {
      const { data: duplicate } = await supabase.from("memory_items").select("id").eq("owner_id", user.id).eq("title", payload.title).is("deleted_at", null).limit(1).maybeSingle();
      if (duplicate && !window.confirm("فيه معلومة بنفس العنوان محفوظة بالفعل. تحب تضيف نسخة تانية؟")) {
        setSaving(false);
        return;
      }
    }
    const result = editing
      ? await supabase.from("memory_items").update(payload).eq("id", editing)
      : await supabase.from("memory_items").insert(payload);
    if (result.error) setError(result.error.message);
    else {
      setShowForm(false);
      setDraft(emptyDraft);
      setEditing(null);
      await loadMemories();
    }
    setSaving(false);
  }

  async function togglePin(item: MemoryItem) {
    const supabase = createClient();
    const { error: updateError } = await supabase.from("memory_items").update({ is_pinned: !item.is_pinned }).eq("id", item.id);
    if (updateError) setError(updateError.message);
    else await loadMemories();
  }

  async function archiveMemory(id: string) {
    if (!window.confirm("تنقل المعلومة للأرشيف؟")) return;
    const supabase = createClient();
    const { error: updateError } = await supabase.from("memory_items").update({ archived_at: new Date().toISOString() }).eq("id", id);
    if (updateError) setError(updateError.message);
    else await loadMemories();
  }

  async function deleteMemory(id: string) {
    if (!window.confirm("نقل المعلومة إلى سلة المحذوفات؟")) return;
    const supabase = createClient();
    const { error: deleteError } = await supabase.from("memory_items").update({ deleted_at: new Date().toISOString() }).eq("id", id);
    if (deleteError) setError(deleteError.message);
    else await loadMemories();
  }

  const categories = Array.from(new Set(items.map((item) => item.category)));

  return (
    <section className="memory-module">
      <div className="memory-heading">
        <div><div className="eyebrow"><span className="eyebrow-line"/> MEMORY CORE</div><h1>مركز الذاكرة</h1><p>معلوماتك وقراراتك محفوظة بمصدرها، وتحت سيطرتك.</p></div>
        <button className="primary-button" onClick={startNew}><Plus size={16}/> معلومة جديدة</button>
      </div>

      <div className="memory-toolbar">
        <label className="memory-search"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث في الذاكرة..."/></label>
        <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="تصفية حسب التصنيف">
          <option value="all">كل التصنيفات</option>
          {categories.map((itemCategory) => <option key={itemCategory} value={itemCategory}>{itemCategory}</option>)}
          {!categories.includes("decision") && <option value="decision">سجل القرارات</option>}
        </select>
        <span className="memory-count">{items.length} معلومة</span>
      </div>

      {error && <div className="memory-error" role="alert">{error}</div>}

      {showForm && <form className="memory-editor" onSubmit={saveMemory}>
        <div className="memory-editor-head"><strong>{editing ? "تعديل المعلومة" : "إضافة معلومة للذاكرة"}</strong><button type="button" onClick={() => setShowForm(false)} aria-label="إغلاق"><X size={17}/></button></div>
        <label>العنوان<input required maxLength={140} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="مثال: قرار تسعير Da3wety"/></label>
        <label>التفاصيل<textarea required rows={4} value={draft.content} onChange={(event) => setDraft({ ...draft, content: event.target.value })} placeholder="اكتب المعلومة أو القرار بالتفصيل..."/></label>
        <div className="memory-editor-row">
          <label>التصنيف<select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })}><option value="general">عام</option><option value="project">مشروع</option><option value="decision">قرار</option><option value="preference">تفضيل</option><option value="workflow">طريقة عمل</option><option value="market">السوق</option></select></label>
          <label>المشروع المرتبط<select value={draft.project_id} onChange={(event) => setDraft({ ...draft, project_id: event.target.value })}><option value="">بدون مشروع</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name} — {project.projectType === "business" ? "بيزنس" : project.projectType === "portfolio" ? "بورتفوليو" : "داخلي"}</option>)}</select></label>
          <label>وسوم، افصل بينها بفاصلة<input value={draft.tags} onChange={(event) => setDraft({ ...draft, tags: event.target.value })} placeholder="Da3wety, تسعير"/></label>
        </div>
        <div className="memory-editor-actions"><button type="button" className="memory-cancel" onClick={() => setShowForm(false)}>إلغاء</button><button className="primary-button" disabled={saving}>{saving ? "جارٍ الحفظ..." : "حفظ في الذاكرة"}</button></div>
      </form>}

      {loading ? <div className="memory-empty">جارٍ تحميل الذاكرة...</div> : visibleItems.length === 0 ? (
        <div className="memory-empty"><Brain size={30}/><strong>{items.length ? "مفيش نتائج مطابقة" : "لسه الذاكرة فاضية"}</strong><p>{items.length ? "جرّب كلمة بحث أو تصنيف مختلف." : "ابدأ بإضافة قراراتك ومعلومات مشاريعك المهمة."}</p>{!items.length && <button className="primary-button" onClick={startNew}><Plus size={15}/> أضف أول معلومة</button>}</div>
      ) : (
        <div className="memory-list">{visibleItems.map((item) => <article className="memory-card" key={item.id}>
          <div className="memory-card-top"><span className="memory-category">{item.category}</span><span className="memory-date">{new Date(item.updated_at).toLocaleDateString("ar-EG")}</span></div>
          <h3>{item.title}</h3><p>{item.content}</p>{item.project_id && <div className="memory-linked-project">مشروع: {projects.find((project) => project.id === item.project_id)?.name ?? "مشروع مرتبط"} · {projects.find((project) => project.id === item.project_id)?.projectType === "portfolio" ? "بورتفوليو" : projects.find((project) => project.id === item.project_id)?.projectType === "internal" ? "داخلي" : "بيزنس"}</div>}
          {!!item.tags.length && <div className="memory-tags">{item.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div>}
          <div className="memory-card-actions">
            <button onClick={() => void togglePin(item)} title={item.is_pinned ? "إلغاء التثبيت" : "تثبيت"}><Pin size={14}/>{item.is_pinned ? "مثبتة" : "تثبيت"}</button>
            <button onClick={() => startEdit(item)}><Pencil size={14}/> تعديل</button>
            <button onClick={() => void archiveMemory(item.id)}><Archive size={14}/> أرشفة</button>
            <button className="memory-delete" onClick={() => void deleteMemory(item.id)}><Trash2 size={14}/> حذف</button>
          </div>
        </article>)}</div>
      )}
    </section>
  );
}
