"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const supabase = createClient();
      const result = mode === "signin"
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
        : await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
          });

      if (result.error) throw result.error;

      if (mode === "signup" && !result.data.session) {
        setMessage("تم إنشاء الحساب. راجع بريدك الإلكتروني لتأكيده، ثم ارجع وسجّل الدخول.");
      } else {
        router.replace(searchParams.get("next") || "/");
        router.refresh();
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "حصل خطأ غير متوقع.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link href="/" className="auth-brand">NOBI<span>AI</span></Link>
        <div className="eyebrow auth-eyebrow">PERSONAL COMMAND CENTER</div>
        <h1>{mode === "signin" ? "أهلاً بعودتك" : "إنشاء حساب NOBI"}</h1>
        <p className="auth-description">سجّل دخولك للوصول إلى مشاريعك وذاكرتك الخاصة.</p>

        <form onSubmit={handleSubmit} className="auth-form">
          <label>البريد الإلكتروني
            <input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
          </label>
          <label>كلمة المرور
            <input type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="8 أحرف على الأقل" />
          </label>
          <button className="primary-button auth-submit" disabled={busy}>{busy ? "جارٍ التنفيذ..." : mode === "signin" ? "تسجيل الدخول" : "إنشاء الحساب"}</button>
        </form>

        {error && <p className="auth-error" role="alert">{error}</p>}
        {message && <p className="auth-message" role="status">{message}</p>}
        <button className="auth-switch" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); setMessage(""); }}>
          {mode === "signin" ? "لسه معندكش حساب؟ أنشئ حساب جديد" : "عندك حساب بالفعل؟ سجّل الدخول"}
        </button>
        <Link href="/" className="auth-back">العودة إلى لوحة التحكم</Link>
      </section>
    </main>
  );
}
