"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Budget } from "@/lib/budget-types";

const BudgetPreview = dynamic(() => import("@/components/budget-preview").then((mod) => mod.BudgetPreview), { ssr: false });
type SavedBudget = { id: string; budget: Budget; logo: string | null; themeColor: string };

export function SavedBudget({ id, userId }: { id: string; userId: string }) {
  const router = useRouter();
  const [saved, setSaved] = useState<SavedBudget | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setSaved(null);
    setError("");
    async function load() {
      try {
        const response = await fetch(`/api/budgets/${encodeURIComponent(id)}`, { cache: "no-store", signal: controller.signal, headers: { "X-Expected-User-Id": userId } });
        if (response.status === 401) { window.location.replace("/login"); return; }
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Não foi possível abrir o orçamento.");
        setSaved({ ...data, budget: { ...data.budget, date: new Date(data.budget.date) } });
      } catch (error) {
        if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "Verifique sua conexão e tente novamente.");
      }
    }
    void load();
    return () => controller.abort();
  }, [id, retry, userId]);
  if (error) return <main className="mx-auto flex max-w-lg flex-col items-center gap-4 p-8"><p role="alert" className="text-red-700">{error}</p><Button onClick={() => setRetry((value) => value + 1)}>Tentar novamente</Button><Button asChild variant="outline"><Link href="/historico">Voltar ao histórico</Link></Button></main>;
  if (!saved) return <main role="status" className="flex min-h-screen items-center justify-center gap-2 text-slate-600"><Loader2 className="h-5 w-5 animate-spin" /> Carregando orçamento…</main>;
  return <BudgetPreview budget={saved.budget} logo={saved.logo} themeColor={saved.themeColor} onClose={() => router.push("/historico")} onNewBudget={() => router.push("/")} />;
}
