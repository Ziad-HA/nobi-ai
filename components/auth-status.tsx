"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LogIn, LogOut } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export default function AuthStatus() {
  const [email, setEmail] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setReady(true);
      return;
    }

    const supabase = createClient();
    let mounted = true;

    supabase.auth.getUser()
      .then(({ data }) => {
        if (!mounted) return;
        setEmail(data.user?.email ?? null);
        setReady(true);
      })
      .catch(() => {
        if (mounted) setReady(true);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setEmail(session?.user?.email ?? null);
      setReady(true);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  if (!ready) return <span className="auth-status-loading" aria-label="جارٍ تحميل الحساب" />;
  if (!isSupabaseConfigured()) return <Link href="/login" className="auth-status-link"><LogIn size={15}/> إعداد الربط</Link>;
  if (!email) return <Link href="/login" className="auth-status-link"><LogIn size={15}/> دخول</Link>;

  return (
    <div className="auth-status-user">
      <span title={email}>{email}</span>
      <button aria-label="تسجيل الخروج" title="تسجيل الخروج" onClick={async () => {
        const supabase = createClient();
        await supabase.auth.signOut();
        window.location.href = "/login";
      }}><LogOut size={15}/></button>
    </div>
  );
}
