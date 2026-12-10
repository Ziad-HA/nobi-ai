"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Activity, ArchiveRestore, Download, Search, ShieldCheck, Trash2, RotateCcw, CalendarDays, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type SearchItem = { id: string; title: string; subtitle: string; kind: string; href: string };
type ActivityItem = { id: string; action: string; entity_type: string; entity_title: string | null; created_at: string };
type TrashItem = { id: string; title: string; table: "tasks" | "projects" | "memory_items" | "knowledge_documents"; deleted_at: string };

const labels: Record<string, string> = {
  projects: "مشروع", tasks: "مهمة", memory_items: "معلومة", knowledge_documents: "مستند",
};

export default function WorkspaceTools({ onNavigate }: { onNavigate: (key: string) => void }) {
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const [results, setResults] = useState<SearchItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [trash, setTrash] = useState<TrashItem[]>([]);
  const [todayTasks, setTodayTasks] = useState<{id:string;title:string;due_at:string|null;priority:string;status:string}[]>([]);
  const [busyId, setBusyId] = useState("");
  const [exporting, setExporting] = useState(false);
  const searchSequence = useRef(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadPanels = useCallback(async () => {
    const supabase = createClient();
    const today = new Date();
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate()).toISOString();
    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1).toISOString();
    const [a, t, p, m, k, due] = await Promise.all([
      supabase.from("workspace_activity").select("id,action,entity_type,entity_title,created_at").order("created_at", {ascending:false}).limit(8),
      supabase.from("tasks").select("id,title,deleted_at").not("deleted_at","is",null).limit(20),
      supabase.from("projects").select("id,name,deleted_at").not("deleted_at","is",null).limit(20),
      supabase.from("memory_items").select("id,title,deleted_at").not("deleted_at","is",null).limit(20),
      supabase.from("knowledge_documents").select("id,title,deleted_at").not("deleted_at","is",null).limit(20),
      supabase.from("tasks").select("id,title,due_at,priority,status").is("deleted_at",null).neq("status","done").gte("due_at",start).lt("due_at",end).order("priority",{ascending:false}).limit(8),
    ]);
    const panelError = [a.error,t.error,p.error,m.error,k.error,due.error].find(Boolean);
    if (panelError) setError(panelError.message);
    if (!a.error) setActivity((a.data ?? []) as ActivityItem[]);
    const deleted: TrashItem[] = [
      ...((t.data ?? []).map((x: {id:string;title:string;deleted_at:string})=>({id:x.id,title:x.title,table:"tasks" as const,deleted_at:x.deleted_at}))),
      ...((p.data ?? []).map((x: {id:string;name:string;deleted_at:string})=>({id:x.id,title:x.name,table:"projects" as const,deleted_at:x.deleted_at}))),
      ...((m.data ?? []).map((x: {id:string;title:string;deleted_at:string})=>({id:x.id,title:x.title,table:"memory_items" as const,deleted_at:x.deleted_at}))),
      ...((k.data ?? []).map((x: {id:string;title:string;deleted_at:string})=>({id:x.id,title:x.title,table:"knowledge_documents" as const,deleted_at:x.deleted_at}))),
    ];
    setTrash(deleted.sort((x,y)=>new Date(y.deleted_at).getTime()-new Date(x.deleted_at).getTime()));
    setTodayTasks((due.data ?? []) as typeof todayTasks);
  }, []);

  useEffect(() => { void loadPanels(); }, [loadPanels]);
  useEffect(() => { const handler = (event: KeyboardEvent) => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); searchRef.current?.focus(); } }; window.addEventListener("keydown", handler); return () => window.removeEventListener("keydown", handler); }, []);

  const runSearch = useCallback(async (value: string) => {
    setQuery(value);
    const requestId = ++searchSequence.current;
    const normalized = value.trim().slice(0, 80);
    if (normalized.length < 2) { setResults([]); setSearching(false); return; }
    setSearching(true); setError("");
    const term = normalized.replace(/[%,_.*()\\[\\]{}"']/g, " ").replace(/\\s+/g, " ").trim();
    if (!term) { setResults([]); setSearching(false); return; }
    try {
      const supabase = createClient();
      const [p,t,m,k] = await Promise.all([
        supabase.from("projects").select("id,name,description").is("deleted_at",null).or(`name.ilike.%${term}%,description.ilike.%${term}%`).limit(5),
        supabase.from("tasks").select("id,title,description").is("deleted_at",null).or(`title.ilike.%${term}%,description.ilike.%${term}%`).limit(5),
        supabase.from("memory_items").select("id,title,content").is("deleted_at",null).or(`title.ilike.%${term}%,content.ilike.%${term}%`).limit(5),
        supabase.from("knowledge_documents").select("id,title,content_text").is("deleted_at",null).or(`title.ilike.%${term}%,content_text.ilike.%${term}%`).limit(5),
      ]);
      if (requestId !== searchSequence.current) return;
      const queryError = [p.error,t.error,m.error,k.error].find(Boolean);
      if (queryError) throw queryError;
      const items: SearchItem[] = [
        ...((p.data ?? []).map((x: {id:string;name:string;description:string|null})=>({id:x.id,title:x.name,subtitle:x.description ?? "مشروع",kind:"projects",href:"projects"}))),
        ...((t.data ?? []).map((x: {id:string;title:string;description:string|null})=>({id:x.id,title:x.title,subtitle:x.description ?? "مهمة",kind:"tasks",href:"tasks"}))),
        ...((m.data ?? []).map((x: {id:string;title:string;content:string})=>({id:x.id,title:x.title,subtitle:x.content,kind:"memory_items",href:"memory"}))),
        ...((k.data ?? []).map((x: {id:string;title:string;content_text:string})=>({id:x.id,title:x.title,subtitle:x.content_text,kind:"knowledge_documents",href:"import"}))),
      ];
      setResults(items.slice(0,12));
    } catch (searchError) {
      if (requestId === searchSequence.current) {
        setResults([]);
        setError(searchError instanceof Error ? searchError.message : "تعذر إكمال البحث.");
      }
    } finally {
      if (requestId === searchSequence.current) setSearching(false);
    }
  }, []);

  async function restore(item: TrashItem) {
    setBusyId(item.id); setError(""); setNotice("");
    const { error: updateError } = await createClient().from(item.table).update({deleted_at:null}).eq("id",item.id);
    if (updateError) setError(updateError.message);
    else { setNotice("تمت استعادة العنصر."); await loadPanels(); }
    setBusyId("");
  }

  async function permanentlyDelete(item: TrashItem) {
    if (!window.confirm("حذف نهائي؟ لا يمكن التراجع عن هذا الإجراء.")) return;
    setBusyId(item.id); setError(""); setNotice("");
    const { error: deleteError } = await createClient().from(item.table).delete().eq("id",item.id);
    if (deleteError) setError(deleteError.message);
    else { setNotice("تم الحذف النهائي."); await loadPanels(); }
    setBusyId("");
  }

  async function exportWorkspace() {
    if (exporting) return;
    setExporting(true); setError(""); setNotice("");
    try {
      const supabase = createClient();
      const tables = ["profiles","projects","tasks","memory_items","knowledge_documents","workspace_activity"] as const;
      const entries = await Promise.all(tables.map(async (table) => {
        const allRows: Record<string, unknown>[] = [];
        const pageSize = 500;
        for (let offset = 0; ; offset += pageSize) {
          const {data,error:readError} = await supabase.from(table).select("*").range(offset,offset + pageSize - 1);
          if (readError) throw readError;
          const page = (data ?? []) as Record<string, unknown>[];
          allRows.push(...page);
          if (page.length < pageSize) break;
        }
        return [table,allRows] as const;
      }));
      const payload = { exported_at: new Date().toISOString(), format: "nobi-workspace-v1", data: Object.fromEntries(entries) };
      const blob = new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href=url; link.download=`nobi-backup-${new Date().toISOString().slice(0,10)}.json`;
      document.body.appendChild(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice("تم تجهيز نسخة JSON من كل البيانات المتاحة لحسابك.");
    } catch (backupError) {
      setError(backupError instanceof Error ? backupError.message : "تعذر إنشاء النسخة الاحتياطية.");
    } finally {
      setExporting(false);
    }
  }

  const actionLabel = (action:string) => action === "insert" ? "إضافة" : action === "update" ? "تعديل" : "حذف";
  const todayLabel = useMemo(()=>new Date().toLocaleDateString("ar-EG",{weekday:"long",day:"numeric",month:"long"}),[]);

  return <section className="workspace-tools">
    <div className="workspace-tools-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> CONTROL / CENTER</div><h2>مركز التحكم</h2><p>بحث شامل، مهام اليوم، سجل النشاط، واستعادة البيانات.</p></div><button className="primary-button" disabled={exporting} onClick={()=>void exportWorkspace()}><Download size={15}/> {exporting ? "جاري تجهيز النسخة..." : "تصدير نسخة احتياطية"}</button></div>
    {error && <div className="memory-error" role="alert">{error}</div>}
    {notice && <div className="memory-success" role="status">{notice}</div>}
    <div className="workspace-tools-grid">
      <article className="panel workspace-search-panel">
        <div className="panel-heading"><div><h3><Search size={15}/> البحث الشامل</h3><p>المشاريع والمهام والذاكرة والمستندات</p></div></div>
        <label className="memory-search"><Search size={16}/><input ref={searchRef} value={query} onChange={e=>void runSearch(e.target.value)} placeholder="اكتب كلمتين على الأقل..."/></label>
        {searching ? <p className="workspace-muted">جاري البحث...</p> : query.trim().length >= 2 ? <div className="workspace-results">{results.map(item=><button type="button" className="workspace-result" key={item.kind+item.id} onClick={()=>onNavigate(item.href)}><span>{labels[item.kind]}</span><div><strong>{item.title}</strong><small>{item.subtitle}</small></div></button>)}{!results.length && <p className="workspace-muted">لا توجد نتائج مطابقة.</p>}</div> : <p className="workspace-muted">ابدأ الكتابة للبحث في بيانات مساحة العمل.</p>}
      </article>
      <article className="panel">
        <div className="panel-heading"><div><h3><CalendarDays size={15}/> مهام اليوم</h3><p>{todayLabel}</p></div><span className="date-chip">{todayTasks.length} مهام</span></div>
        {todayTasks.length ? <div className="workspace-compact-list">{todayTasks.map(task=><div key={task.id}><CheckCircle2 size={14}/><span>{task.title}</span><small>{task.priority==="high"?"عالية":task.priority==="low"?"منخفضة":"متوسطة"}</small></div>)}</div> : <p className="workspace-muted">مفيش مهام بتاريخ استحقاق النهارده. أضف تاريخ استحقاق للمهام من مركز المهام.</p>}
      </article>
      <article className="panel">
        <div className="panel-heading"><div><h3><Activity size={15}/> سجل النشاط</h3><p>آخر التغييرات المحفوظة تلقائيًا</p></div></div>
        {activity.length ? <div className="workspace-compact-list">{activity.map(item=><div key={item.id}><Activity size={14}/><span>{actionLabel(item.action)} {labels[item.entity_type] ?? item.entity_type}: {item.entity_title ?? "بدون عنوان"}</span><small>{new Date(item.created_at).toLocaleDateString("ar-EG")}</small></div>)}</div> : <p className="workspace-muted">سجل النشاط هيظهر هنا مع أول تغيير على بياناتك بعد تفعيل النظام.</p>}
      </article>
      <article className="panel">
        <div className="panel-heading"><div><h3><ArchiveRestore size={15}/> سلة المحذوفات</h3><p>استعادة العناصر أو حذفها نهائيًا</p></div><span className="date-chip">{trash.length}</span></div>
        {trash.length ? <div className="workspace-trash-list">{trash.map(item=><div key={item.table+item.id}><div><strong>{item.title}</strong><small>{labels[item.table]} · {new Date(item.deleted_at).toLocaleDateString("ar-EG")}</small></div><button disabled={busyId===item.id} title="استعادة" onClick={()=>void restore(item)}><RotateCcw size={14}/></button><button disabled={busyId===item.id} title="حذف نهائي" onClick={()=>void permanentlyDelete(item)}><Trash2 size={14}/></button></div>)}</div> : <p className="workspace-muted">سلة المحذوفات فاضية.</p>}
      </article>
    </div>
    <div className="workspace-safety-note"><ShieldCheck size={15}/> النسخة الاحتياطية تُنزّل على جهازك. لا توجد خدمة تخزين مدفوعة أو نسخ سحابية تلقائية.</div>
  </section>;
}
