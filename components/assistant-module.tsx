"use client";

import { FormEvent, useRef, useState } from "react";
import { Bot, Send, Sparkles, User, LoaderCircle } from "lucide-react";

type Message = { role: "user" | "assistant"; content: string; sources?: string[] };

export default function AssistantModule() {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "أنا NOBI. أقدر أبحث في ذاكرتك ومشاريعك وأساعدك تفهم السياق. اسألني عن أي قرار أو معلومة محفوظة." },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [providerMissing, setProviderMissing] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = input.trim();
    if (!question || loading) return;
    setInput("");
    setMessages((old) => [...old, { role: "user", content: question }]);
    setLoading(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: question, history: messages.slice(-8) }),
      });
      const data = await response.json();
      if (!response.ok && !data.answer) throw new Error(data.error || "حصل خطأ أثناء تجهيز الإجابة.");
      setProviderMissing(Boolean(data.needsApiKey));
      setMessages((old) => [...old, { role: "assistant", content: data.answer || "ملقتش إجابة مناسبة في البيانات المتاحة.", sources: data.sources ?? [] }]);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 50);
    } catch (error) {
      setMessages((old) => [...old, { role: "assistant", content: error instanceof Error ? error.message : "تعذر الاتصال بالمساعد." }]);
    } finally {
      setLoading(false);
    }
  }

  return <section className="memory-module assistant-module">
    <div className="memory-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> NOBI / AI ASSISTANT</div><h1>المساعد الذكي</h1><p>إجابات مرتبطة بذاكرتك ومشاريعك، مع إظهار المصادر المستخدمة.</p></div><div className="assistant-status"><i/> {providerMissing ? "وضع البحث في الذاكرة" : "متصل بالذاكرة"}</div></div>
    {providerMissing && <div className="memory-error">البحث في الذاكرة يعمل، لكن توليد الإجابات بالذكاء الاصطناعي يحتاج إضافة OPENAI_API_KEY في متغيرات Vercel Preview. لن يتم اختلاق إجابات بدلًا من ذلك.</div>}
    <div className="assistant-chat">
      <div className="assistant-messages">{messages.map((message, index) => <div className={`assistant-message ${message.role}`} key={index}><div className="assistant-message-icon">{message.role === "assistant" ? <Bot size={17}/> : <User size={16}/>}</div><div className="assistant-message-body"><p>{message.content}</p>{message.sources && message.sources.length > 0 && <div className="assistant-sources"><span>المصادر</span>{message.sources.map((source) => <small key={source}>{source}</small>)}</div>}</div></div>)}{loading && <div className="assistant-message"><div className="assistant-message-icon"><Bot size={17}/></div><div className="assistant-message-body loading-copy"><LoaderCircle size={15}/> براجع الذاكرة والمشاريع...</div></div>}<div ref={bottomRef}/></div>
      <form className="assistant-composer" onSubmit={send}><input value={input} onChange={(event) => setInput(event.target.value)} placeholder="اسأل NOBI عن مشروع أو قرار أو معلومة..." disabled={loading}/><button type="submit" disabled={loading || !input.trim()} aria-label="إرسال"><Send size={17}/></button></form>
      <div className="assistant-footnote"><Sparkles size={13}/> المساعد يستند إلى المعلومات التي استوردتها أو حفظتها داخل NOBI.</div>
    </div>
  </section>;
}
