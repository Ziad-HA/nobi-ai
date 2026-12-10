"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Check, Circle, Plus, Trash2, Columns3, List } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Task = { id: string; title: string; description: string | null; status: "todo" | "in_progress" | "done"; priority: "low" | "medium" | "high"; due_at: string | null; project_id: string | null; created_at: string };
type Project = { id: string; name: string };

export default function TasksModule() {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [title, setTitle] = useState("");
  const [projectId, setProjectId] = useState("");
  const [priority, setPriority] = useState<Task["priority"]>("medium");
  const [filter, setFilter] = useState("open");
  const [view, setView] = useState<"list" | "board">("board");
  const [dueAt, setDueAt] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.replace("/login"); return; }
    const [t, p] = await Promise.all([
      supabase.from("tasks").select("id,title,description,status,priority,due_at,project_id,created_at").is("deleted_at", null).order("created_at", { ascending: false }),
      supabase.from("projects").select("id,name").is("deleted_at", null).neq("status", "archived").order("name"),
    ]);
    if (t.error) setError(t.error.message); else setTasks((t.data ?? []) as Task[]);
    if (p.error) setError(p.error.message); else setProjects(p.data ?? []);
    setLoading(false);
  }, [router]);
  useEffect(() => { void load(); }, [load]);

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!title.trim()) return;
    const supabase = createClient(); const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.replace("/login"); return; }
    const { error: insertError } = await supabase.from("tasks").insert({ owner_id: user.id, title: title.trim(), project_id: projectId || null, priority, due_at: dueAt ? new Date(`${dueAt}T23:59:00`).toISOString() : null });
    if (insertError) setError(insertError.message); else { setTitle(""); setDueAt(""); await load(); }
  }
  async function update(task: Task, status: Task["status"]) {
    const { error: updateError } = await createClient().from("tasks").update({ status }).eq("id", task.id);
    if (updateError) setError(updateError.message); else await load();
  }
  async function remove(id: string) {
    const { error: deleteError } = await createClient().from("tasks").update({ deleted_at: new Date().toISOString() }).eq("id", id);
    if (deleteError) setError(deleteError.message); else await load();
  }

  const filtered = tasks.filter((task) => filter === "all" || (filter === "open" ? task.status !== "done" : task.status === filter));
  return <section className="memory-module"><div className="memory-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> WORKSPACE / TASKS</div><h1>مركز المهام</h1><p>حوّل الخطط إلى خطوات واضحة وتابع التنفيذ.</p></div><div className="assistant-status"><i/> {tasks.filter((t) => t.status !== "done").length} مفتوحة</div></div>
    <form className="task-create-form" onSubmit={add}><input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="اكتب المهمة الجديدة..."/><select value={projectId} onChange={(e) => setProjectId(e.target.value)}><option value="">بدون مشروع</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select><select value={priority} onChange={(e) => setPriority(e.target.value as Task["priority"])}><option value="low">أولوية منخفضة</option><option value="medium">متوسطة</option><option value="high">عالية</option></select><input type="date" value={dueAt} onChange={e=>setDueAt(e.target.value)} aria-label="تاريخ الاستحقاق"/><button className="primary-button"><Plus size={15}/> إضافة</button></form>
    <div className="memory-toolbar"><div className="task-filters"><button type="button" className={view === "board" ? "selected" : ""} onClick={() => setView("board")}><Columns3 size={13}/> لوحة</button><button type="button" className={view === "list" ? "selected" : ""} onClick={() => setView("list")}><List size={13}/> قائمة</button><button type="button" className={filter === "open" ? "selected" : ""} onClick={() => setFilter("open")}>المفتوحة</button><button type="button" className={filter === "in_progress" ? "selected" : ""} onClick={() => setFilter("in_progress")}>قيد التنفيذ</button><button type="button" className={filter === "done" ? "selected" : ""} onClick={() => setFilter("done")}>المكتملة</button><button type="button" className={filter === "all" ? "selected" : ""} onClick={() => setFilter("all")}>الكل</button></div><span className="memory-count">{filtered.length} مهمة</span></div>
    {error && <div className="memory-error">{error}</div>}{loading ? <div className="memory-empty">جارٍ تحميل المهام...</div> : filtered.length === 0 ? <div className="memory-empty"><Check size={28}/><strong>مفيش مهام في العرض ده</strong><p>أضف مهمة جديدة للبدء.</p></div> : view === "list" ? <div className="task-list">{filtered.map((task) => <article className={`task-row ${task.status === "done" ? "task-done" : ""}`} key={task.id}><button className="task-check" onClick={() => void update(task, task.status === "done" ? "todo" : "done")} aria-label="تغيير حالة المهمة">{task.status === "done" ? <Check size={17}/> : <Circle size={17}/>}</button><div className="task-copy"><strong>{task.title}</strong><span>{projects.find((p) => p.id === task.project_id)?.name ?? "بدون مشروع"} · {task.priority === "high" ? "أولوية عالية" : task.priority === "low" ? "أولوية منخفضة" : "أولوية متوسطة"}{task.due_at ? ` · استحقاق ${new Date(task.due_at).toLocaleDateString("ar-EG")}` : ""}</span></div><select value={task.status} onChange={(e) => void update(task, e.target.value as Task["status"])}><option value="todo">قيد الانتظار</option><option value="in_progress">قيد التنفيذ</option><option value="done">مكتملة</option></select><button className="task-delete" onClick={() => void remove(task.id)} aria-label="نقل لسلة المحذوفات"><Trash2 size={15}/></button></article>)}</div> : <div className="task-kanban">{(["todo","in_progress","done"] as const).map(status=><section className="task-kanban-column" key={status}><h3>{status==="todo"?"قيد الانتظار":status==="in_progress"?"قيد التنفيذ":"مكتملة"} <span>{filtered.filter(task=>task.status===status).length}</span></h3>{filtered.filter(task=>task.status===status).map(task=><article className="task-kanban-card" key={task.id}><strong>{task.title}</strong><small>{projects.find(p=>p.id===task.project_id)?.name ?? "بدون مشروع"}</small><small>{task.priority==="high"?"أولوية عالية":task.priority==="low"?"أولوية منخفضة":"أولوية متوسطة"}</small>{task.due_at && <small>استحقاق {new Date(task.due_at).toLocaleDateString("ar-EG")}</small>}<select value={task.status} onChange={e=>void update(task,e.target.value as Task["status"])}><option value="todo">قيد الانتظار</option><option value="in_progress">قيد التنفيذ</option><option value="done">مكتملة</option></select><button className="task-delete" onClick={()=>void remove(task.id)} aria-label="نقل لسلة المحذوفات"><Trash2 size={14}/></button></article>)}</section>)}</div>}
  </section>;
}
