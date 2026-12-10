"use client";

import { useMemo, useState } from "react";
import { Clapperboard, Copy, Download, Film, Save, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Props = { projectId: string; projectName: string };

export default function VideoCreator({ projectId, projectName }: Props) {
  const defaultOffer = projectName.toLowerCase().includes("da3wety") || projectName.includes("دعوتي")
    ? "دعوات إلكترونية للأفراح والخطوبة"
    : "";
  const [offer, setOffer] = useState(defaultOffer);
  const [audience, setAudience] = useState("");
  const [platform, setPlatform] = useState("Instagram");
  const [goal, setGoal] = useState("زيادة الوصول");
  const [style, setStyle] = useState("مشكلة وحل");
  const [insight, setInsight] = useState("");
  const [result, setResult] = useState("");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const generated = useMemo(() => {
    if (!result) return null;
    return result;
  }, [result]);

  function generate() {
    if (!offer.trim()) {
      setError("اكتب المنتج أو الخدمة اللي الفيديو هيتكلم عنها.");
      return;
    }
    const audienceLine = audience.trim() || "الأشخاص المهتمين بالخدمة";
    const proof = insight.trim()
      ? `نقطة مبنية على أداء سابق: ${insight.trim()}`
      : "اختبر الفكرة دي وقارن نتيجتها بمتوسط أداء آخر فيديوهاتك؛ مفيش ضمان للانتشار.";
    const hook = style === "قصة قصيرة"
      ? `في موقف بيحصل كتير مع ${audienceLine}… وده الحل.`
      : style === "عرض المنتج"
        ? `لو بتدور على ${offer.trim()}، ركّز في التفاصيل دي.`
        : `لسه بتواجه المشكلة دي؟ خليني أوريك طريقة أبسط.`;
    const scenes = [
      ["0–3 ثواني | Hook", hook, "لقطة قريبة + نص كبير على الشاشة."],
      ["3–7 ثواني | المشكلة", `اعرض موقفًا واقعيًا يهم ${audienceLine} من غير تهويل.`, "لقطة سريعة توضّح المشكلة."],
      ["7–14 ثانية | الحل", `قدّم ${offer.trim()} واشرح في جملة واحدة إزاي بيساعد.`, "استعراض واضح للمنتج أو الخدمة أثناء الاستخدام."],
      ["14–20 ثانية | دليل أو تفصيلة", "اعرض ميزة حقيقية أو تجربة موثّقة أو خطوة من وراء الكواليس.", "لقطات B-roll قصيرة مع كتابة الميزة."],
      ["20–25 ثانية | CTA", goal === "زيادة المبيعات" ? "ابعتلنا رسالة واعرف التفاصيل." : goal === "جذب عملاء" ? "اكتب سؤالك في التعليقات أو ابعتلنا رسالة." : "احفظ الفيديو وشاركه مع شخص ممكن يستفيد.", "خاتمة واضحة واسم البيزنس."]
    ];
    const caption = `${hook}\n\n${offer.trim()} — محتوى مخصص لـ ${audienceLine}. ${goal === "زيادة المبيعات" ? "راسلنا لمعرفة التفاصيل." : "قولنا رأيك أو سؤالك في التعليقات."}`;
    const hashtags = `#${projectName.replace(/[^\p{L}\p{N}]/gu, "")} #محتوى #${platform === "TikTok" ? "تيك_توك" : "ريلز"}`;
    const output = [
      `فكرة الفيديو: ${offer.trim()} — ${style}`,
      `المنصة: ${platform} | الهدف: ${goal} | المدة المقترحة: 20–30 ثانية`,
      `الجمهور: ${audienceLine}`,
      "",
      "السكريبت وتقسيم المشاهد:",
      ...scenes.flatMap(([time, line, visual], index) => [`${index + 1}. ${time}`, `   الكلام: ${line}`, `   الصورة: ${visual}`]),
      "",
      `الكابشن:\n${caption}`,
      "",
      `هاشتاجات مقترحة:\n${hashtags}`,
      "",
      `ملاحظة التحسين: ${proof}`,
      "قبل النشر: استخدم لقطات أصلية وحقوق استخدام سليمة، وأضف ترجمة على الشاشة، واختبر أول 2–3 ثوانٍ."
    ].join("\n");
    setTitle(`${offer.trim()} — ${style}`);
    setResult(output);
    setError("");
    setNotice("");
  }

  async function saveDraft() {
    if (!projectId || !generated || !title) return;
    setBusy(true); setError(""); setNotice("");
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      setError(authError?.message || "سجّل الدخول الأول عشان تحفظ السكريبت.");
      setBusy(false);
      return;
    }
    const { error: saveError } = await supabase.from("marketing_content").insert({
      owner_id: user.id,
      project_id: projectId,
      platform,
      title,
      body: generated,
      content_type: "video_script",
      status: "draft"
    });
    if (saveError) setError(saveError.message);
    else setNotice("اتحفظ السكريبت في Content Studio كمسودة.");
    setBusy(false);
  }

  async function copyScript() {
    if (!generated) return;
    try {
      await navigator.clipboard.writeText(generated);
      setNotice("تم نسخ السكريبت.");
    } catch {
      setError("المتصفح منع النسخ التلقائي. حدّد النص وانسخه يدويًا.");
    }
  }

  function downloadScript() {
    if (!generated) return;
    const blob = new Blob([generated], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "nobi-video-script.txt";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return <section className="video-creator">
    <div className="video-creator-heading">
      <span className="video-creator-icon"><Film size={20}/></span>
      <div><strong>AI Video Creator</strong><p>حوّل فكرة البيزنس إلى سكريبت ومشاهد جاهزة للتصوير والمونتاج.</p></div>
      <span className="video-creator-tag"><Sparkles size={12}/> Video Lab</span>
    </div>
    <div className="video-creator-form">
      <label>المنتج أو الخدمة<input value={offer} onChange={(e) => setOffer(e.target.value)} placeholder="مثال: دعوات إلكترونية للأفراح"/></label>
      <label>الجمهور المستهدف<input value={audience} onChange={(e) => setAudience(e.target.value)} placeholder="مثال: المقبلين على الزواج"/></label>
      <div className="suite-form-row">
        <label>المنصة<select value={platform} onChange={(e) => setPlatform(e.target.value)}><option>Instagram</option><option>TikTok</option></select></label>
        <label>هدف الفيديو<select value={goal} onChange={(e) => setGoal(e.target.value)}><option>زيادة الوصول</option><option>جذب عملاء</option><option>زيادة المبيعات</option></select></label>
      </div>
      <div className="suite-form-row">
        <label>أسلوب الفيديو<select value={style} onChange={(e) => setStyle(e.target.value)}><option>مشكلة وحل</option><option>عرض المنتج</option><option>قصة قصيرة</option></select></label>
        <label>ملاحظة من فيديو ناجح (اختياري)<input value={insight} onChange={(e) => setInsight(e.target.value)} placeholder="مثال: البداية بسؤال حققت تفاعلًا أعلى"/></label>
      </div>
      <button type="button" className="primary-button" onClick={generate}><Clapperboard size={15}/> إنشاء فكرة وسكريبت</button>
    </div>
    {error && <div className="memory-error" role="alert">{error}</div>}
    {notice && <div className="suite-notice">{notice}</div>}
    {generated && <div className="video-creator-output">
      <div className="video-creator-output-head"><div><strong>{title}</strong><small>سكريبت مقترح — راجعه قبل التصوير والنشر</small></div><div className="video-creator-actions"><button type="button" onClick={() => void copyScript()}><Copy size={14}/> نسخ</button><button type="button" onClick={downloadScript}><Download size={14}/> TXT</button><button type="button" onClick={() => void saveDraft()} disabled={busy}><Save size={14}/> {busy ? "جارٍ الحفظ" : "حفظ"}</button></div></div>
      <pre>{generated}</pre>
    </div>}
    <div className="suite-info-note"><Sparkles size={16}/><p><strong>بوضوح:</strong> الإصدار ده بيجهّز الفكرة والسكريبت وتقسيم المشاهد والكابشن. مش بيصدّر فيديو MP4 أو بيضمن الريتش. ربط بيانات الأداء الحقيقية وتوليد الفيديو المرئي هيتضافوا لما نجهّز تكاملاتهم الرسمية.</p></div>
  </section>;
}
