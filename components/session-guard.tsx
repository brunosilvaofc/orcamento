"use client";

import { useEffect, useState, type ReactNode } from "react";
import { isAuthSessionMissingError } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

export function SessionGuard({ userId, children }: { userId: string; children: ReactNode }) {
  const [valid, setValid] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    const invalidate = () => {
      if (!active) return;
      setValid(false);
      window.location.replace("/login");
    };
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session || session.user.id !== userId) invalidate();
    });
    const verify = async () => {
      try {
        const { data: { user }, error } = await supabase.auth.getUser();
        if (!error && user?.id !== userId) invalidate();
        if (error && (isAuthSessionMissingError(error) || [401, 403].includes(error.status ?? 0))) invalidate();
      } catch { /* The server still authorizes every protected operation. */ }
    };
    const onVisible = () => { if (document.visibilityState === "visible") void verify(); };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) { setValid(false); window.location.reload(); }
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onPageShow);
    void verify();
    return () => {
      active = false;
      subscription.unsubscribe();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [userId]);

  if (!valid) return <p role="status" className="p-8 text-center text-slate-600">Redirecionando para entrar...</p>;
  return children;
}
