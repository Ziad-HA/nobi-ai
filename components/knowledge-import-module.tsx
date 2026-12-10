"use client";

import { ChangeEvent, useCallback, useEffect, useState } from "react";
import { FileArchive, FileText, LoaderCircle, Search, Trash2, UploadCloud } from "lucide-react";
import JSZip from "jszip";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Project = { id: string; name: string; projectType: "business" | "portfolio" | "internal" };
type DocumentRow = { id: string; title: string; source_name: string | null; source_type: string; created_at: string; project_id: string | null };


async function hashText(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function importChatGPTZip(file: File, projectId: string) {
  const zip = await JSZip.loadAsync(file);
  const entry = Object.values(zip.files).find((item) => !item.dir && item.name.toLowerCase().endsWith("conversations.json"));
  if (!entry) throw new Error("ملف ZIP لا يحتوي على conversations.json من تصدير ChatGPT.");
  const parsed: unknown = JSON.parse(await entry.async("string"));
  const conversations = Array.isArray(parsed) ? parsed : (parsed && typeof parsed === "object" && Array.isArray((parsed as { conversations?: unknown[] }).conversations) ? (parsed as { conversations: unknown[] }).conversations : []);
  if (!conversations.length) throw new Error("لم أجد محادثات داخل ملف التصدير.");
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("سجّل الدخول أولًا.");
  const rows: { owner_id: string; project_id: string | null; title: string; content_text: string; source_type: string; source_name: string; content_hash: string; metadata: Record<string, unknown> }[] = [];
  conversations.forEach((raw, conversationIndex) => {
    if (!raw || typeof raw !== "object") return;
    const conversation = raw as { title?: string; id?: string; mapping?: Record<string, { message?: { author?: { role?: string }; content?: { parts?: unknown[]; text?: string }; create_time?: number } | null }> };
    const messages = Object.values(conversation.mapping ?? {}).flatMap((node) => {
      const message = node?.message;
      if (!message || !["user", "assistant"].includes(message.author?.role ?? "")) return [];
      const text = (message.content?.parts ?? []).filter((part): part is string => typeof part === "string").join("\n") || message.content?.text || "";
      return text.trim() ? [{ role: message.author?.role ?? "assistant", text: text.trim(), time: message.create_time ?? 0 }] : [];
    }).sort((a, b) => a.time - b.time);
    if (!messages.length) return;
    const content = messages.map((message) => `${message.role === "user" ? "المستخدم" : "ChatGPT"}: ${message.text}`).join("\n\n");
    for (let offset = 0, chunk = 0; offset < content.length; offset += 16000, chunk++) {
      const part = content.slice(offset, offset + 16000);
      rows.push({ owner_id: user.id, project_id: projectId || null, title: `${(conversation.title || `محادثة ${conversationIndex + 1}`).slice(0, 150)}${content.length > 16000 ? ` — جزء ${chunk + 1}` : ""}`, content_text: part, source_type: "chatgpt_export", source_name: file.name, content_hash: "", metadata: { conversation_id: conversation.id ?? null, message_count: messages.length, chunk_index: chunk + 1 } });
    }
  });
  if (!rows.length) throw new Error("لم أجد رسائل نصية قابلة للاستيراد.");
  for (const row of rows) row.content_hash = await hashText(row.content_text);
  const existing = new Set<string>();
  const hashes = rows.map((row) => row.content_hash);
  for (let i = 0; i < hashes.length; i += 100) {
    const { data, error } = await supabase.from("knowledge_documents").select("content_hash").eq("owner_id", user.id).in("content_hash", hashes.slice(i, i + 100));
    if (error) throw error;
    (data ?? []).forEach((item) => { if (item.content_hash) existing.add(item.content_hash); });
  }
  const seen = new Set<string>();
  const fresh = rows.filter((row) => !existing.has(row.content_hash) && !seen.has(row.content_hash) && (seen.add(row.content_hash), true));
  for (let i = 0; i < fresh.length; i += 25) {
    const { error } = await supabase.from("knowledge_documents").insert(fresh.slice(i, i + 25));
    if (error) throw error;
  }
  return { imported: fresh.length, skipped: rows.length - fresh.length };
}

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
      supabase.from("projects").select("id,name,metadata").neq("status", "archived").order("name"),
      supabase.from("knowledge_documents").select("id,title,source_name,source_type,created_at,project_id").is("deleted_at", null).order("created_at", { ascending: false }).limit(100),
    ]);
    if (p.error) setError(p.error.message);
    else setProjects((p.data ?? []).map((project) => ({ id: project.id, name: project.name, projectType: project.metadata?.project_type === "portfolio" ? "portfolio" : project.metadata?.project_type === "internal" ? "internal" : "business" })));
    if (d.error) setError(d.error.message);
    else setDocuments((d.data ?? []) as DocumentRow[]);
    setLoading(false);
  }, [router]);

  useEffect(() => { void load(); }, [load]);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".zip") && file.size > 4 * 1024 * 1024) {
      setError("الملف أكبر من الحد الحالي (4 ميجابايت). صدّر المحادثات بصيغة JSON أصغر أو قسّم الملف.");
      return;
    }
    setUploading(true); setError(""); setMessage("");
    try {
      let result: { imported: number; skipped: number };
      if (file.name.toLowerCase().endsWith(".zip")) {
        result = await importChatGPTZip(file, projectId);
      } else {
        const form = new FormData();
        form.append("file", file);
        if (projectId) form.append("project_id", projectId);
        const response = await fetch("/api/import", { method: "POST", body: form });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "تعذر استيراد الملف.");
        result = data;
      }
      setMessage(`تم استيراد ${result.imported} جزء/محادثة، وتجاوز ${result.skipped} مكرر.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "حصل خطأ أثناء الاستيراد.");
    } finally { setUploading(false); }
  }

  async function remove(id: string) {
    if (!window.confirm("نقل المستند إلى سلة المحذوفات؟")) return;
    const { error: deleteError } = await createClient().from("knowledge_documents").update({ deleted_at: new Date().toISOString() }).eq("id", id);
    if (deleteError) setError(deleteError.message);
    else await load();
  }

  const visible = documents.filter((doc) => `${doc.title} ${doc.source_name ?? ""}`.toLowerCase().includes(query.toLowerCase()));

  return <section className="memory-module">
    <div className="memory-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> KNOWLEDGE / IMPORT</div><h1>استيراد المعرفة</h1><p>أضف تصدير ChatGPT أو ملفاتك للأرشفة والبحث، واربط كل ملف بالبيزنس أو المشروع الصحيح.</p></div><div className="assistant-status"><i/> {documents.length} مستند</div></div>
    <div className="import-panel">
      <div className="import-icon"><UploadCloud size={24}/></div><h2>أضف ملفاتك إلى ذاكرة NOBI</h2><p>يدعم تصدير ChatGPT بصيغة ZIP أو JSON، بالإضافة إلى TXT وMarkdown وCSV وPDF وWord وExcel.</p>
      <label className="import-project-label">اربط الملفات بمشروع (اختياري)<select value={projectId} onChange={(event) => setProjectId(event.target.value)}><option value="">بدون مشروع</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name} — {project.projectType === "business" ? "بيزنس" : project.projectType === "portfolio" ? "بورتفوليو" : "داخلي"}</option>)}</select></label>
      <label className="import-file-button"><input type="file" accept=".zip,.json,.txt,.md,.csv,.pdf,.docx,.xlsx" onChange={upload} disabled={uploading}/>{uploading ? <><LoaderCircle size={17} className="spin"/> جارٍ قراءة الملف وحفظه...</> : <><FileArchive size={17}/> اختر ملفًا للاستيراد</>}</label>
      <small>ملف ZIP يُقرأ داخل المتصفح دون حد رفع الخادم؛ باقي الملفات حتى 4 ميجابايت. يمكنك حذف المستندات لاحقًا.</small>
    </div>
    {message && <div className="memory-success">{message}</div>}{error && <div className="memory-error">{error}</div>}
    <div className="memory-toolbar"><label className="memory-search"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث في الملفات المستوردة..."/></label><span className="memory-count">{visible.length} مستند</span></div>
    {loading ? <div className="memory-empty">جارٍ تحميل المستندات...</div> : visible.length === 0 ? <div className="memory-empty"><FileText size={28}/><strong>مفيش ملفات مستوردة لسه</strong><p>ارفع أول ملف عشان تضيفه لقاعدة المعرفة.</p></div> : <div className="knowledge-list">{visible.map((doc) => <article className="knowledge-row" key={doc.id}><div className="knowledge-file-icon"><FileText size={17}/></div><div className="knowledge-file-copy"><strong>{doc.title}</strong><span>{doc.source_name || doc.source_type} · {new Date(doc.created_at).toLocaleDateString("ar-EG")}</span></div><button onClick={() => void remove(doc.id)} aria-label="حذف المستند"><Trash2 size={15}/></button></article>)}</div>}
  </section>;
}
