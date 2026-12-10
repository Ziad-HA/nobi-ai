"use client";

import { useEffect, useState } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { LucideIcon } from "lucide-react";
import AuthStatus from "@/components/auth-status";
import MemoryModule from "@/components/memory-module";
import ProjectsModule from "@/components/projects-module";
import TasksModule from "@/components/tasks-module";
import AssistantModule from "@/components/assistant-module";
import KnowledgeImportModule from "@/components/knowledge-import-module";
import SettingsModule from "@/components/settings-module";
import {
  Activity, ArrowDownLeft, ArrowUpLeft, Bell, Bot, Brain, BriefcaseBusiness,
  Check, ChevronLeft, CircleHelp, Code2, Command, FileText,
  Film, Gauge, Github, Globe2, LayoutDashboard, Menu, MessageCircle,
  Plus, Search, Settings2, ShieldCheck, Sparkles, Target, Users,
  Video, Workflow, X, Zap
} from "lucide-react";

type NavItem = { label: string; icon: LucideIcon; key: string };

const navGroups: { title: string; items: NavItem[] }[] = [
  { title: "مساحة العمل", items: [
    { label: "نظرة عامة", icon: LayoutDashboard, key: "overview" },
    { label: "المشاريع", icon: BriefcaseBusiness, key: "projects" },
    { label: "مركز المهام", icon: Check, key: "tasks" },
  ]},
  { title: "الذكاء والمحتوى", items: [
    { label: "الذاكرة الذكية", icon: Brain, key: "memory" },
    { label: "المساعد الذكي", icon: Bot, key: "assistant" },
    { label: "استيراد المعرفة", icon: FileText, key: "import" },
    { label: "مصنع الفيديو", icon: Film, key: "video" },
    { label: "إدارة السوشيال", icon: Globe2, key: "social" },
    { label: "صندوق العملاء", icon: MessageCircle, key: "inbox" },
    { label: "باحث السوق المصري", icon: Target, key: "market" },
  ]},
  { title: "التطوير", items: [
    { label: "GitHub & Vercel", icon: Code2, key: "developer" },
    { label: "بناء البورتفوليو", icon: FileText, key: "portfolio" },
  ]},
];


const projects = [
  { name: "Da3wety", category: "منصة دعوات إلكترونية", status: "نشط", color: "rose", initials: "D" },
  { name: "Albeen", category: "تجربة كروت ومناسبات", status: "نشط", color: "violet", initials: "A" },
  { name: "STREET", category: "متجر إلكتروني", status: "قيد التطوير", color: "amber", initials: "S" },
  { name: "UNSEEN", category: "تجربة سيارات فائقة الفخامة", status: "قيد التطوير", color: "blue", initials: "U" },
];

const integrations = [
  { name: "GitHub", detail: "المستودعات والكود", icon: Github },
  { name: "Vercel", detail: "النشر ومراقبة المواقع", icon: Activity },
  { name: "Instagram", detail: "المحتوى والتحليلات", icon: Globe2 },
  { name: "TikTok", detail: "الفيديوهات والنشر", icon: Video },
];

const activities = [
  { title: "تم تجهيز مساحة العمل", detail: "NOBI AI بدأ من هنا", time: "الآن", icon: Sparkles },
  { title: "تم ربط مستودع GitHub", detail: "Ziad-HA / nobi-ai", time: "منذ قليل", icon: Github },
  { title: "تم إنشاء مشروع Vercel", detail: "nobi-ai — في انتظار أول push", time: "منذ قليل", icon: Activity },
];

export default function Home() {
  const [active, setActive] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [showNotice, setShowNotice] = useState(true);
  const [workspaceProjects, setWorkspaceProjects] = useState<DashboardProject[]>([]);
  const [openTasks, setOpenTasks] = useState(0);
  const [dashboardLoading, setDashboardLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured()) { setDashboardLoading(false); return; }
    let cancelled = false;
    async function loadDashboard() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { if (!cancelled) setDashboardLoading(false); return; }
      await fetch("/api/workspace/initialize", { method: "POST" });
      const [projectResult, taskResult] = await Promise.all([
        supabase.from("projects").select("name,category,status,color").order("created_at", { ascending: false }),
        supabase.from("tasks").select("id", { count: "exact", head: true }).neq("status", "done"),
      ]);
      if (cancelled) return;
      if (!projectResult.error) setWorkspaceProjects((projectResult.data ?? []).map((project) => ({ name: project.name, category: project.category ?? "مشروع", status: project.status === "active" ? "نشط" : project.status === "paused" ? "متوقف مؤقتًا" : "مؤرشف", color: project.color ?? "violet", initials: project.name.slice(0, 1).toUpperCase() })));
      if (!taskResult.error) setOpenTasks(taskResult.count ?? 0);
      setDashboardLoading(false);
    }
    void loadDashboard();
    return () => { cancelled = true; };
  }, []);

  const activeLabel = navGroups.flatMap((group) => group.items).find((item) => item.key === active)?.label ?? "نظرة عامة";

  return (
    <main className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand-row">
          <div className="brand-mark"><Command size={21} strokeWidth={2.4} /></div>
          <div><div className="brand-name">NOBI<span>AI</span></div><div className="brand-caption">PERSONAL COMMAND CENTER</div></div>
          <button className="icon-button mobile-close" onClick={() => setSidebarOpen(false)} aria-label="إغلاق القائمة"><X size={18}/></button>
        </div>

        <div className="workspace-switch">
          <div className="workspace-avatar">N</div>
          <div className="workspace-copy"><strong>مساحة نوبي</strong><span>مساحة شخصية</span></div>
          <ChevronLeft size={16} className="muted-icon"/>
        </div>

        <nav className="side-nav">
          {navGroups.map((group) => <div className="nav-group" key={group.title}>
            <div className="nav-heading">{group.title}</div>
            {group.items.map((item) => {
              const Icon = item.icon;
              return <button key={item.key} className={`nav-item ${active === item.key ? "active" : ""}`} onClick={() => { setActive(item.key); setSidebarOpen(false); }}>
                <Icon size={17}/><span>{item.label}</span>{item.key === "inbox" && <i className="nav-dot"/>}
              </button>;
            })}
          </div>)}
        </nav>

        <div className="sidebar-bottom">
          <div className="system-status"><span className="status-light"/><div><strong>النظام جاهز</strong><small>الواجهة الأساسية تعمل</small></div></div>
          <button className="nav-item" onClick={() => setActive("settings")}><Settings2 size={17}/><span>الإعدادات</span></button>
          <div className="profile-row"><div className="profile-avatar">N</div><div className="profile-copy"><strong>Nobi</strong><span>المالك</span></div><CircleHelp size={17} className="muted-icon"/></div>
        </div>
      </aside>

      {sidebarOpen && <button className="sidebar-scrim" onClick={() => setSidebarOpen(false)} aria-label="إغلاق القائمة"/>}

      <section className="main-area">
        <header className="topbar">
          <div className="topbar-right">
            <button className="icon-button menu-trigger" onClick={() => setSidebarOpen(true)} aria-label="فتح القائمة"><Menu size={20}/></button>
            <div className="breadcrumb">NOBI AI <ChevronLeft size={14}/> <span>{activeLabel}</span></div>
          </div>
          <div className="topbar-actions">
            <AuthStatus />
            <label className="search-box"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث في مساحة العمل..." /></label>
            <button className="icon-button notification-button" aria-label="الإشعارات"><Bell size={18}/><i/></button>
            <div className="top-avatar">N</div>
          </div>
        </header>

        <div className="page-content">
          {active === "projects" ? <ProjectsModule /> : active === "tasks" ? <TasksModule /> : active === "assistant" ? <AssistantModule /> : active === "import" ? <KnowledgeImportModule /> : active === "settings" ? <SettingsModule /> : active === "overview" ? <>
            <section className="welcome-row">
              <div><div className="eyebrow"><span className="eyebrow-line"/> مساحة تحكمك الشخصية</div><h1>صباح الإبداع، <span>نوبي.</span></h1><p>كل مشاريعك ومحتواك وشغلك… في مكان واحد.</p></div>
              <button className="primary-button" onClick={() => setActive("tasks")}><Plus size={17}/> مهمة جديدة</button>
            </section>

            {showNotice && <div className="notice-banner"><div className="notice-icon"><ShieldCheck size={19}/></div><div><strong>الأساس اتبنى — ولسه بنوصل الخدمات</strong><p>الواجهة جاهزة. ربط الحسابات والذاكرة الدائمة والنشر التلقائي هيتم بعد إعداد مفاتيح API والصلاحيات الرسمية.</p></div><button className="icon-button" onClick={() => setShowNotice(false)} aria-label="إخفاء التنبيه"><X size={17}/></button></div>}

            <div className="section-heading"><div><h2>نظرة عامة</h2><p>ملخص سريع لحالة مساحة العمل</p></div><span className="date-chip"><Activity size={14}/> مباشر</span></div>
            <div className="stats-grid">
              <StatCard icon={BriefcaseBusiness} label="المشاريع" value={dashboardLoading ? "—" : String(workspaceProjects.length).padStart(2, "0")} note="مشاريع في مساحة العمل" tone="purple"/>
              <StatCard icon={Workflow} label="المهام المفتوحة" value={dashboardLoading ? "—" : String(openTasks).padStart(2, "0")} note="المهام غير المكتملة" tone="blue"/>
              <StatCard icon={Video} label="الفيديوهات" value="00" note="في قائمة الإنتاج" tone="pink"/>
              <StatCard icon={Users} label="العملاء المحتملين" value="00" note="اربط صندوق العملاء للبدء" tone="orange"/>
            </div>

            <div className="content-grid">
              <section className="panel projects-panel">
                <div className="panel-heading"><div><h3>مشاريعك</h3><p>مساحات العمل اللي هتديرها من هنا</p></div><button className="text-button" onClick={() => setActive("projects")}>كل المشاريع <ArrowUpLeft size={15}/></button></div>
                <div className="project-list">{workspaceProjects.filter((project) => !query || (project.name + project.category).toLowerCase().includes(query.toLowerCase())).map((project) => <div className="project-item" key={project.name}>
                  <div className={`project-logo ${project.color}`}>{project.initials}</div><div className="project-info"><strong>{project.name}</strong><span>{project.category}</span></div><span className={`project-status ${project.status === "نشط" ? "is-active" : ""}`}>{project.status}</span><ChevronLeft size={16} className="muted-icon"/>
                </div>)}</div>
              </section>

              <section className="panel activity-panel">
                <div className="panel-heading"><div><h3>آخر النشاطات</h3><p>التغييرات الأخيرة في النظام</p></div><span className="live-indicator"><i/> LIVE</span></div>
                <div className="timeline">{activities.map((activity, index) => { const Icon = activity.icon; return <div className="timeline-item" key={activity.title}><div className="timeline-icon"><Icon size={16}/></div><div className="timeline-copy"><strong>{activity.title}</strong><span>{activity.detail}</span></div><time>{activity.time}</time>{index < activities.length - 1 && <i className="timeline-line"/>}</div>; })}</div>
              </section>
            </div>

            <section className="panel integrations-panel">
              <div className="panel-heading"><div><h3>الخدمات والربط</h3><p>حالة الاتصالات الخارجية</p></div><span className="muted-caption">4 خدمات مخطط ربطها</span></div>
              <div className="integration-grid">{integrations.map((item) => { const Icon = item.icon; return <div className="integration-item" key={item.name}><div className="integration-icon"><Icon size={19}/></div><div className="integration-copy"><strong>{item.name}</strong><span>{item.detail}</span></div><span className="connection-state"><i/> غير مربوط</span></div>; })}</div>
            </section>

            <section className="bottom-grid">
              <div className="focus-card"><div className="focus-orb"><Sparkles size={23}/></div><div><span className="focus-label">الخطوة التالية</span><h3>نبني ذاكرة NOBI الذكية</h3><p>نجمع معلومات مشاريعك وقراراتك في مكان واحد، مع مصدر وتاريخ لكل معلومة.</p><button className="light-button" onClick={() => setActive("memory")}>افتح مركز الذاكرة <ArrowDownLeft size={15}/></button></div></div>
              <div className="mini-card"><div className="mini-icon"><Zap size={19}/></div><div><strong>وضع التنفيذ</strong><p>موافقة منك قبل النشر أو التغييرات المهمة.</p><span className="mode-pill"><span/> Hybrid mode</span></div></div>
            </section>
          </> : active === "memory" ? <MemoryModule /> : <ModulePlaceholder active={active} label={activeLabel} onBack={() => setActive("overview")}/>}
          <footer className="footer"><span>© 2026 NOBI AI</span><span>مصمم لإدارة شغلك بذكاء <Sparkles size={13}/></span><span>الإصدار 0.1.0</span></footer>
        </div>
      </section>
    </main>
  );
}

function StatCard({ icon: Icon, label, value, note, tone }: { icon: LucideIcon; label: string; value: string; note: string; tone: string }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19}/></div><div className="stat-value">{value}</div><div className="stat-label">{label}</div><div className="stat-note">{note}</div></div>;
}

function ModulePlaceholder({ active, label, onBack }: { active: string; label: string; onBack: () => void }) {
  const descriptions: Record<string, string> = {
    projects: "إدارة كل براند ومشروع في مساحة مستقلة، مع أهدافه وملف هويته ومهامه.",
    tasks: "نظم المهام والأولويات، وحدد ما يحتاج موافقتك وما يمكن تنفيذه تلقائيًا.",
    memory: "قاعدة معرفة تحفظ قراراتك ومعلومات مشاريعك ومصادرها، وتساعد NOBI على استرجاع السياق.",
    video: "من الفكرة والسكريبت إلى المونتاج والمراجعة وتجهيز الفيديو للنشر.",
    social: "تقويم محتوى موحد وتحليلات وجدولة عبر الاتصالات الرسمية المتاحة.",
    inbox: "مكان موحد لمحادثات العملاء، مع مسودات ردود ومراجعة قبل الإرسال.",
    market: "رصد اتجاهات السوق المصري وتحليل المحتوى العام وصناعة أفكار أصلية.",
    developer: "متابعة مستودعات GitHub ونشر Vercel ومراجعة التغييرات بأمان.",
    portfolio: "تحديث البورتفوليو من المشاريع والإنجازات التي توافق على نشرها.",
    settings: "إدارة الحسابات والصلاحيات والنسخ الاحتياطية وحدود الاستخدام.",
  };
  const Icon = active === "memory" ? Bot : active === "video" ? Film : active === "developer" ? Code2 : active === "inbox" ? MessageCircle : active === "projects" ? BriefcaseBusiness : Gauge;
  return <div className="placeholder-wrap"><div className="placeholder-card"><div className="placeholder-icon"><Icon size={28}/></div><span className="eyebrow">قريبًا في NOBI AI</span><h1>{label}</h1><p>{descriptions[active] ?? "الموديول ده هيتضاف في المراحل الجاية من البناء."}</p><div className="placeholder-status"><span/> تم تجهيز مكان الموديول في الخطة</div><button className="primary-button" onClick={onBack}><ChevronLeft size={16}/> العودة للرئيسية</button></div></div>;
}
