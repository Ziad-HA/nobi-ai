import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const starterProjects = [
  { name: "Da3wety", slug: "da3wety", description: "منصة دعوات زفاف إلكترونية لإنشاء الدعوات وتخصيصها ومشاركتها مع الضيوف.", category: "منصة SaaS / دعوات إلكترونية", status: "active", color: "rose" },
  { name: "Albeen", slug: "albeen", description: "تجربة كروت رقمية ودعوات تفاعلية للمناسبات والرسائل الشخصية.", category: "كروت رقمية ومناسبات", status: "active", color: "violet" },
  { name: "STREET", slug: "street", description: "مشروع متجر إلكتروني لمنتجات الأزياء والملابس.", category: "E-commerce", status: "paused", color: "amber" },
  { name: "UNSEEN", slug: "unseen", description: "مفهوم رقمي فاخر للسيارات الخارقة وتجارب عرض ثلاثية الأبعاد.", category: "Luxury automotive concept", status: "paused", color: "blue" },
  { name: "NOBI AI", slug: "nobi-ai", description: "مساعد شخصي لإدارة المشاريع والمهام والذاكرة واستيراد المعرفة.", category: "AI / Productivity", status: "active", color: "violet" },
];

export async function POST() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "سجّل الدخول أولًا." }, { status: 401 });

    const { data: profile } = await supabase.from("profiles").select("workspace_initialized").eq("id", user.id).maybeSingle();
    if (profile?.workspace_initialized) return NextResponse.json({ initialized: true, seeded: 0 });

    const { count, error: countError } = await supabase.from("projects").select("id", { count: "exact", head: true });
    if (countError) throw countError;
    let seeded = 0;
    if (!count) {
      const rows = starterProjects.map((project) => ({ ...project, owner_id: user.id }));
      const { error: seedError } = await supabase.from("projects").upsert(rows, { onConflict: "owner_id,slug", ignoreDuplicates: true });
      if (seedError) throw seedError;
      seeded = rows.length;
    }
    const { error: profileError } = await supabase.from("profiles").upsert({ id: user.id, workspace_initialized: true });
    if (profileError) throw profileError;
    return NextResponse.json({ initialized: true, seeded });
  } catch (error) {
    console.error("workspace initialization failed", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "تعذر تجهيز مساحة العمل." }, { status: 500 });
  }
}
