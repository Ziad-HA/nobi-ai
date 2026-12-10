"use client";

import { FormEvent, useState } from "react";
import { Bot, Send, Sparkles } from "lucide-react";

type Message = { role: "user" | "assistant"; text: string };

export default function AiAssistant() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [prompt, setPrompt] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = prompt.trim();
    if (!message || sending) return;

    setMessages((current) => [...current, { role: "user", text: message }]);
    setPrompt("");
    setError("");
    setSending(true);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تعذر تشغيل المساعد.");
      setMessages((current) => [...current, { role: "assistant", text: data.answer }]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "حصل خطأ أثناء الاتصال.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="settings-ai-panel">
      <div className="settings-ai-heading">
        <span className="settings-ai-icon"><Bot size={19}/></span>
        <div><strong>NOBI AI Assistant</strong><small>Gemini API · مجاني ضمن حدود الخطة المجانية</small></div>
        <span className="settings-ai-badge"><Sparkles size={12}/> AI</span>
      </div>
      <p className="settings-ai-description">اسأل عن التسويق أو التخطيط أو كتابة المحتوى. المساعد لا يقرأ بيانات مشاريعك تلقائيًا في هذه النسخة؛ ابعت له السياق اللي عايزه يحلله.</p>
      <div className="settings-ai-messages" aria-live="polite">
        {messages.length === 0 && <div className="settings-ai-empty">ابدأ بسؤال مثل: «اقترح خطة محتوى أسبوعية لدعوتي بميزانية صفر».</div>}
        {messages.map((message, index) => <div className={`settings-ai-message ${message.role}`} key={index}><span>{message.role === "user" ? "أنت" : "NOBI"}</span><p>{message.text}</p></div>)}
        {sending && <div className="settings-ai-thinking">NOBI بيجهز الإجابة...</div>}
      </div>
      {error && <div className="memory-error" role="alert">{error}</div>}
      <form className="settings-ai-form" onSubmit={send}>
        <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="اكتب سؤالك هنا..." rows={2} maxLength={8000} disabled={sending}/>
        <button type="submit" disabled={sending || !prompt.trim()} aria-label="إرسال الرسالة"><Send size={16}/></button>
      </form>
      <small className="settings-ai-privacy">مفتاح API محفوظ على السيرفر فقط. تجنب إرسال كلمات المرور أو بيانات العملاء الحساسة.</small>
    </section>
  );
}
