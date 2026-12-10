"use client";

import { ChangeEvent, useCallback, useEffect, useState } from "react";
import { Archive, FileArchive, FileText, LoaderCircle, Search, Trash2, UploadCloud } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Project = { id: string; name: string };
type DocumentRow = { id: string; title: string; source_name: string | null; source_type: string; created_at: string; project_id: string | null };

export default function KnowledgeImportModule() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [projectId, setProjectId] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.replace("/login?next=/"); return; }
    const [p, d] = await Promise.all([
      supabase.from("projects").select("id,name").neq("status", "archived").order("name"),
      supabase.from("knowledge_documents").select("id,title,source_name,source_type,created_at,project_id").order("created_at", { ascending: false }).limit(100),
    ]);
    if (p.error) setError(p.error.message);
    else setProjects(p.data ?? []);
    if (d.error) setError(d.error.message);
    else setDocuments((d.data ?? []) as DocumentRow[]);
    setLoading(false);
  }, [router]);

  useEffect(() => { void load(); }, [load]);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setError("الملف أكبر من الحد الحالي (4 ميجابايت). صدّر المحادثات بصيغة JSON أصغر أو قسّم الملف.");
      return;
    }
    setUploading(true); setError(""); setMessage("");
    const form = new FormData();
    form.append("file", file);
    if (projectId) form.append("project_id", projectId);
    try {
      const response = await fetch("/api/import", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "تعذر استيراد الملف.");
      setMessage(`تم استيراد ${result.imported} جزء/محادثة، وتجاوز ${result.skipped} مكرر.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "حصل خطأ أثناء الاستيراد.");
    } finally { setUploading(false); }
  }

  async function remove(id: string) {
    if (!window.confirm("حذف المستند المستورد؟")) return;
    const { error: deleteError } = await createClient().from("knowledge_documents").delete().eq("id", id);
    if (deleteError) setError(deleteError.message);
    else await load();
  }

  const visible = documents.filter((doc) => `${doc.title} ${doc.source_name ?? ""}`.toLowerCase().includes(query.toLowerCase()));

  return <section className="memory-module">
    <div className="memory-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> KNOWLEDGE / IMPORT</div><h1>استيراد المعرفة</h1><p>أضف تصدير ChatGPT أو ملفاتك عشان NOBI يقدر يرجع لها في المحادثات.</p></div><div className="assistant-status"><i/> {documents.length} مستند</div></div>
    <div className="import-panel">
      <div className="import-icon"><UploadCloud size={24}/></div><h2>أضف ملفاتك إلى ذاكرة NOBI</h2><p>يدعم تصدير ChatGPT بصيغة ZIP أو JSON، بالإضافة إلى TXT وMarkdown وCSV وPDF وWord وExcel.</p>
      <label className="import-project-label">اربط الملفات بمشروع (اختياري)<select value={projectId} onChange={(event) => setProjectId(event.target.value)}><option value="">بدون مشروع</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>
      <label className="import-file-button"><input type="file" accept=".zip,.json,.txt,.md,.csv,.pdf,.docx,.xlsx,.xls" onChange={upload} disabled={uploading}/>{uploading ? <><LoaderCircle size={17} className="spin"/> جارٍ قراءة الملف وحفظه...</> : <><FileArchive size={17}/> اختر ملفًا للاستيراد</>}</label>
      <small>الحد الحالي 4 ميجابايت لكل ملف. يتم حفظ المستندات في حسابك فقط، ويمكن حذفها لاحقًا.</small>
    </div>
    {message && <div className="memory-success">{message}</div>}{error && <div className="memory-error">{error}</div>}
    <div className="memory-toolbar"><label className="memory-search"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث في الملفات المستوردة..."/></label><span className="memory-count">{visible.length} مستند</span></div>
    {loading ? <div className="memory-empty">جارٍ تحميل المستندات...</div> : visible.length === 0 ? <div className="memory-empty"><FileText size={28}/><strong>مفيش ملفات مستوردة لسه</strong><p>ارفع أول ملف عشان تضيفه لقاعدة المعرفة.</p></div> : <div className="knowledge-list">{visible.map((doc) => <article className="knowledge-row" key={doc.id}><div className="knowledge-file-icon"><FileText size={17}/></div><div className="knowledge-file-copy"><strong>{doc.title}</strong><span>{doc.source_name || doc.source_type} · {new Date(doc.created_at).toLocaleDateString("ar-EG")}</span></div><button onClick={() => void remove(doc.id)} aria-label="حذف المستند"><Trash2 size={15}/></button></article>)}</div>}
  </section>;
}
