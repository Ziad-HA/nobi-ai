"use client";

import { useEffect, useState } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { LucideIcon } from "lucide-react";
import AuthStatus from "@/components/auth-status";
import MemoryModule from "@/components/memory-module";
import ProjectsModule from "@/components/projects-module";
import TasksModule from "@/components/tasks-module";
import KnowledgeImportModule from "@/components/knowledge-import-module";
import SettingsModule from "@/components/settings-module";
import WorkspaceTools from "@/components/workspace-tools";
import BusinessSuite from "@/components/business-suite";
import {
  ArrowUpLeft, Brain, BriefcaseBusiness, Check,
  ChevronLeft, CircleHelp, Code2, Command, FileText, Github,
  LayoutDashboard, Menu, Plus, Search, Settings2, Sparkles,
  Workflow, X, Zap, Cloud, Instagram, CalendarDays, Clapperboard,
  BarChart3, Users, Wallet, Target, Lightbulb, FileBarChart
} from "lucide-react";

type NavItem = { label: string; icon: LucideIcon; key: string };
type DashboardProject = {
  id: string;
  name: string;
  category: string;
  status: string;
  color: string;
  initials: string;
  projectType: "business" | "portfolio" | "internal";
};

const navGroups: { title: string; items: NavItem[] }[] = [
  { title: "مساحة العمل", items: [
    { label: "الرئيسية", icon: LayoutDashboard, key: "overview" },
    { label: "المشاريع", icon: BriefcaseBusiness, key: "projects" },
    { label: "المهام", icon: Check, key: "tasks" },
  ]},
  { title: "التسويق والنمو", items: [
    { label: "حسابات التواصل", icon: Instagram, key: "social" },
    { label: "تحليل النتائج", icon: BarChart3, key: "analytics" },
    { label: "تقويم المحتوى", icon: CalendarDays, key: "calendar" },
    { label: "Content Studio", icon: Clapperboard, key: "studio" },
  ]},
  { title: "إدارة البيزنس", items: [
    { label: "العملاء المحتملون", icon: Users, key: "crm" },
    { label: "الإيرادات والمصروفات", icon: Wallet, key: "finance" },
    { label: "الأهداف", icon: Target, key: "goals" },
  ]},
  { title: "الذكاء والتقارير", items: [
    { label: "NOBI Intelligence", icon: Lightbulb, key: "intelligence" },
    { label: "التقارير", icon: FileBarChart, key: "reports" },
  ]},
  { title: "المعرفة", items: [
    { label: "الذاكرة", icon: Brain, key: "memory" },
    { label: "استيراد المعرفة", icon: FileText, key: "import" },
  ]},
  { title: "التطوير", items: [
    { label: "GitHub & Vercel", icon: Code2, key: "developer" },
  ]},
];

export default function Home() {
  const [active, setActive] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [workspaceProjects, setWorkspaceProjects] = useState<DashboardProject[]>([]);
  const [openTasks, setOpenTasks] = useState(0);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setDashboardLoading(false);
      setDashboardError("اربط Supabase من متغيرات البيئة لعرض بيانات مساحة العمل.");
      return;
    }

    let cancelled = false;
    async function loadDashboard() {
      try {
        const supabase = createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;
        if (!user) {
          if (!cancelled) setDashboardLoading(false);
          return;
        }

        const initResponse = await fetch("/api/workspace/initialize", { method: "POST" });
        if (!initResponse.ok) {
          const initData = await initResponse.json().catch(() => ({}));
          throw new Error(initData.error || "تعذر تجهيز مساحة العمل.");
        }

        const [projectResult, taskResult] = await Promise.all([
          supabase.from("projects").select("id,name,category,metadata,status,color").is("deleted_at", null).order("created_at", { ascending: false }),
          supabase.from("tasks").select("id", { count: "exact", head: true }).is("deleted_at", null).neq("status", "done"),
        ]);
        if (projectResult.error) throw projectResult.error;
        if (taskResult.error) throw taskResult.error;
        if (cancelled) return;

        setWorkspaceProjects((projectResult.data ?? []).map((project) => ({
          id: project.id,
          name: project.name,
          category: project.category ?? "مشروع",
          status: project.status === "active" ? "نشط" : project.status === "paused" ? "متوقف مؤقتًا" : "مؤرشف",
          color: project.color ?? "violet",
          initials: project.name.slice(0, 1).toUpperCase(),
          projectType: project.metadata?.project_type === "portfolio" ? "portfolio" : project.metadata?.project_type === "internal" ? "internal" : "business",
        })));
        setOpenTasks(taskResult.count ?? 0);
      } catch (error) {
        if (!cancelled) setDashboardError(error instanceof Error ? error.message : "تعذر تحميل مساحة العمل.");
      } finally {
        if (!cancelled) setDashboardLoading(false);
      }
    }

    void loadDashboard();
    return () => { cancelled = true; };
  }, []);

  const activeLabel = navGroups.flatMap((group) => group.items).find((item) => item.key === active)?.label
    ?? (active === "settings" ? "الإعدادات" : "نظرة عامة");
  const visibleProjects = workspaceProjects.filter((project) =>
    !query || `${project.name} ${project.category}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <main className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand-row">
          <div className="brand-mark"><Command size={21} strokeWidth={2.4} /></div>
          <div><div className="brand-name">NOBI<span>AI</span></div><div className="brand-caption">INDIE WORKSPACE</div></div>
          <button className="icon-button mobile-close" onClick={() => setSidebarOpen(false)} aria-label="إغلاق القائمة"><X size={18}/></button>
        </div>

        <div className="workspace-switch">
          <div className="workspace-avatar">N</div>
          <div className="workspace-copy"><strong>مساحة نوبي</strong><span>إدارة شخصية بسيطة</span></div>
          <ChevronLeft size={16} className="muted-icon"/>
        </div>

        <nav className="side-nav" aria-label="القائمة الرئيسية">
          {navGroups.map((group) => <div className="nav-group" key={group.title}>
            <div className="nav-heading">{group.title}</div>
            {group.items.map((item) => {
              const Icon = item.icon;
              return <button type="button" key={item.key} className={`nav-item ${active === item.key ? "active" : ""}`} onClick={() => { setActive(item.key); setSidebarOpen(false); }}>
                <Icon size={17}/><span>{item.label}</span>
              </button>;
            })}
          </div>)}
        </nav>

        <div className="sidebar-bottom">
          <div className="system-status"><span className="status-light"/><div><strong>مساحة العمل الشخصية</strong><small>بياناتك تحت حسابك</small></div></div>
          <button type="button" className={`nav-item ${active === "settings" ? "active" : ""}`} onClick={() => { setActive("settings"); setSidebarOpen(false); }}><Settings2 size={17}/><span>الإعدادات</span></button>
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
            {active === "overview" && <label className="search-box"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث عن مشروع..." aria-label="البحث عن مشروع"/></label>}
          </div>
        </header>

        <div className="page-content">
          {active === "projects" ? <ProjectsModule />
            : active === "tasks" ? <TasksModule />
            : active === "import" ? <KnowledgeImportModule />
            : active === "settings" ? <SettingsModule />
            : active === "memory" ? <MemoryModule />
            : active === "developer" ? <DeveloperModule />
            : ["social","analytics","calendar","studio","crm","finance","goals","intelligence","reports"].includes(active) ? <BusinessSuite section={active as "social" | "analytics" | "calendar" | "studio" | "crm" | "finance" | "goals" | "intelligence" | "reports"} />
            : <>
              <section className="hero-panel">
                <div className="hero-copy">
                  <div className="hero-kicker"><span/> مساحة عمل مستقلة — على مقاسك</div>
                  <h1>كل شغلك المهم،<br/><span>واضح قدامك.</span></h1>
                  <p>تابع البيزنسات والمهام والأفكار من مكان واحد. بسيط، منظم، ومن غير أدوات زيادة.</p>
                  <div className="hero-actions">
                    <button type="button" className="primary-button" onClick={() => setActive("tasks")}><Plus size={16}/> أضف مهمة</button>
                    <button type="button" className="hero-secondary" onClick={() => setActive("projects")}>استعرض المشاريع <ArrowUpLeft size={15}/></button>
                  </div>
                  <div className="hero-footnote"><ShieldCheckIcon/> بياناتك خاصة، ومفيش خدمات AI مدفوعة شغالة في الخلفية.</div>
                </div>
                <div className="hero-art" aria-hidden="true">
                  <div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/>
                  <div className="hero-core"><Command size={42}/><span>NOBI</span><small>YOUR WORKSPACE</small></div>
                  <div className="hero-float float-project"><BriefcaseBusiness size={16}/><span>مشاريعك</span><strong>{dashboardLoading ? "—" : workspaceProjects.length}</strong></div>
                  <div className="hero-float float-tasks"><Check size={16}/><span>مهام مفتوحة</span><strong>{dashboardLoading ? "—" : openTasks}</strong></div>
                  <div className="hero-spark spark-a"/><div className="hero-spark spark-b"/>
                </div>
              </section>

              {dashboardError && <div className="memory-error" role="alert">{dashboardError}</div>}

              <div className="section-heading dashboard-section-heading"><div><h2>ملخص مساحة العمل</h2><p>نظرة سريعة على اللي شغال دلوقتي</p></div><span className="date-chip"><span className="status-light"/> {dashboardLoading ? "جارٍ التحديث" : "محدّث"}</span></div>
              <div className="stats-grid">
                <StatCard icon={BriefcaseBusiness} label="البيزنسات" value={dashboardLoading ? "—" : String(workspaceProjects.filter((p) => p.projectType === "business").length).padStart(2, "0")} note="دعوتي وقلبين" tone="purple"/>
                <StatCard icon={Code2} label="مشاريع البورتفوليو" value={dashboardLoading ? "—" : String(workspaceProjects.filter((p) => p.projectType === "portfolio").length).padStart(2, "0")} note="مشاريع العرض والتجربة" tone="blue"/>
                <StatCard icon={Workflow} label="المهام المفتوحة" value={dashboardLoading ? "—" : String(openTasks).padStart(2, "0")} note="كل المهام غير المكتملة" tone="green"/>
                <StatCard icon={Brain} label="إجمالي المشاريع" value={dashboardLoading ? "—" : String(workspaceProjects.length).padStart(2, "0")} note="بما فيها مساحة NOBI" tone="orange"/>
              </div>

              <WorkspaceTools onNavigate={setActive} />

              <div className="content-grid dashboard-bottom-grid">
                <section className="panel projects-panel">
                  <div className="panel-heading"><div><h3>مشاريعك</h3><p>بيزنساتك ومشاريع البورتفوليو في قائمة واحدة</p></div><button type="button" className="text-button" onClick={() => setActive("projects")}>كل المشاريع <ArrowUpLeft size={15}/></button></div>
                  <div className="project-list">
                    {visibleProjects.map((project) => <div className="project-item" key={project.id}>
                      <div className={`project-logo ${project.color}`}>{project.initials}</div>
                      <div className="project-info"><strong>{project.name}</strong><span>{project.category}</span></div>
                      <span className={`project-status ${project.status === "نشط" ? "is-active" : ""}`}>{project.status}</span>
                      <ChevronLeft size={16} className="muted-icon"/>
                    </div>)}
                    {dashboardLoading && <div className="project-list-empty">جارٍ تحميل المشاريع...</div>}
                    {!dashboardLoading && visibleProjects.length === 0 && <div className="project-list-empty">{workspaceProjects.length ? "مفيش مشروع مطابق للبحث." : "لسه مفيش مشاريع محفوظة."}</div>}
                  </div>
                </section>

                <section className="panel quick-links-panel">
                  <div className="panel-heading"><div><h3>اختصارات سريعة</h3><p>الأدوات اللي هتحتاجها كل يوم</p></div><Sparkles size={17}/></div>
                  <button type="button" className="quick-link" onClick={() => setActive("memory")}><span className="quick-link-icon"><Brain size={17}/></span><span><strong>مركز الذاكرة</strong><small>قرارات ومعلومات كل مشروع</small></span><ChevronLeft size={16}/></button>
                  <button type="button" className="quick-link" onClick={() => setActive("import")}><span className="quick-link-icon"><FileText size={17}/></span><span><strong>استيراد المعرفة</strong><small>أضف ملفاتك وتصدير محادثاتك</small></span><ChevronLeft size={16}/></button>
                  <button type="button" className="quick-link" onClick={() => setActive("developer")}><span className="quick-link-icon"><Code2 size={17}/></span><span><strong>GitHub & Vercel</strong><small>افتح مستودعك ولوحة النشر</small></span><ChevronLeft size={16}/></button>
                  <div className="quick-links-note"><Zap size={14}/> ركّز على المهم وسيب الباقي بسيط.</div>
                </section>
              </div>
            </>}
          <footer className="footer"><span>© 2026 NOBI AI</span><span>مساحة مستقلة لصناعة وإدارة مشاريعك <Sparkles size={13}/></span><span>v0.2.0</span></footer>
        </div>
      </section>
    </main>
  );
}

function StatCard({ icon: Icon, label, value, note, tone }: { icon: LucideIcon; label: string; value: string; note: string; tone: string }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19}/></div><div className="stat-value">{value}</div><div className="stat-label">{label}</div><div className="stat-note">{note}</div></div>;
}

function DeveloperModule() {
  return <section className="memory-module developer-module">
    <div className="memory-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> BUILD / SHIP</div><h1>GitHub & Vercel</h1><p>اختصارات مباشرة لمتابعة الكود والنشر. NOBI مش بيطلب صلاحيات أو مفاتيح إضافية.</p></div><div className="assistant-status"><i/> روابط جاهزة</div></div>
    <div className="developer-cards">
      <a className="developer-card" href="https://github.com/Ziad-HA/nobi-ai" target="_blank" rel="noreferrer"><span className="developer-card-icon"><Github size={22}/></span><strong>مستودع NOBI AI</strong><p>افتح الكود، راجع الـ Commits، وتابع التغييرات على GitHub.</p><span className="developer-card-link">فتح GitHub <ArrowUpLeft size={14}/></span></a>
      <a className="developer-card" href="https://vercel.com/dashboard" target="_blank" rel="noreferrer"><span className="developer-card-icon"><Cloud size={22}/></span><strong>لوحة Vercel</strong><p>تابع آخر Deployments، وسجلات البناء، وحالة الموقع المنشور.</p><span className="developer-card-link">فتح Vercel <ArrowUpLeft size={14}/></span></a>
      <div className="developer-note"><ShieldCheckIcon/><div><strong>النشر الآمن</strong><p>راجع التغييرات على GitHub قبل دمجها. أي نشر جديد يفضل يمر باختبار Build ناجح، ومفيش تعديل تلقائي على مشاريعك من الصفحة دي.</p></div></div>
    </div>
  </section>;
}

function ShieldCheckIcon() {
  return <span className="shield-check-mark" aria-hidden="true">✓</span>;
}
