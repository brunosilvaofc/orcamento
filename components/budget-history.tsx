"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText, Loader2, Plus, Search, ArrowLeft, ArrowRight, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { AccountMenu } from "@/components/account-menu";
import { formatCurrency } from "@/lib/budget-types";
import { toast } from "react-toastify";

type HistoryRow = { id: string; budget_number: string; client_name: string; grand_total: number; created_at: string };
type HistoryResponse = { budgets: HistoryRow[]; total: number; page: number; pageSize: number };

export function BudgetHistory({ email, userId }: { email: string; userId: string }) {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<HistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setResult(null);
    async function load() {
      try {
        const params = new URLSearchParams({ page: String(page), q: query });
        const response = await fetch(`/api/budgets?${params}`, { cache: "no-store", signal: controller.signal, headers: { "X-Expected-User-Id": userId } });
        if (response.status === 401) { window.location.replace("/login"); return; }
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Não foi possível carregar o histórico.");
        setResult(data);
      } catch (error) {
        if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "Verifique sua conexão e tente novamente.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [page, query, retry, userId]);

  const pages = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;

  async function removeBudget(id: string) {
    if (deletingId || !window.confirm("Excluir este orçamento do seu histórico? Essa ação não pode ser desfeita.")) return;
    setDeletingId(id);
    try {
      const response = await fetch(`/api/budgets/${id}`, { method: "DELETE", headers: { "X-Expected-User-Id": userId } });
      if (response.status === 401) { window.location.replace("/login"); return; }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível excluir o orçamento.");
      toast.success("Orçamento excluído.");
      if (result?.budgets.length === 1 && page > 1) setPage((value) => value - 1);
      else setRetry((value) => value + 1);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível excluir o orçamento.");
    } finally { setDeletingId(null); }
  }
  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 p-4 sm:p-6">
          <div><h1 className="text-xl font-bold text-slate-900">Histórico de orçamentos</h1></div>
          <AccountMenu email={email} />
        </div>
      </header>
      <div className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6">
        <p className="text-sm text-slate-600">Consulte os orçamentos salvos e baixe novamente o PDF.</p>
        <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); setPage(1); setQuery(search.trim()); }}>
          <label className="sr-only" htmlFor="budget-search">Buscar por cliente ou número</label>
          <Input id="budget-search" placeholder="Buscar por cliente ou número" value={search} onChange={(event) => setSearch(event.target.value)} maxLength={100} />
          <Button type="submit" variant="outline"><Search className="h-4 w-4" /><span className="hidden sm:inline">Buscar</span></Button>
        </form>
        {loading && <div role="status" className="flex items-center justify-center gap-2 py-16 text-slate-600"><Loader2 className="h-5 w-5 animate-spin" /> Carregando histórico…</div>}
        {error && <Card className="gap-3 border-red-200 bg-red-50 p-5"><p role="alert" className="text-sm text-red-800">{error}</p><Button variant="outline" onClick={() => setRetry((value) => value + 1)}>Tentar novamente</Button></Card>}
        {!loading && result?.budgets.length === 0 && <Card className="items-center gap-3 p-10 text-center"><FileText className="h-10 w-10 text-slate-400" /><h2 className="font-semibold">{query ? "Nenhum orçamento encontrado" : "Seu histórico começa aqui"}</h2><p className="text-sm text-slate-500">{query ? "Tente buscar por outro nome ou número." : "Os orçamentos que você gerar aparecerão nesta lista."}</p>{!query && <Button asChild className="text-slate-950"><Link href="/">Criar orçamento</Link></Button>}</Card>}
        {!loading && result && result.budgets.length > 0 && <>
          <p className="text-xs text-slate-500">{result.total} orçamento{result.total === 1 ? "" : "s"} encontrado{result.total === 1 ? "" : "s"}</p>
          <ul className="space-y-3">
            {result.budgets.map((row) => <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4 shadow-sm transition-colors hover:border-amber-400">
              <Link href={`/historico/${row.id}`} className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3 p-1 focus-visible:outline-2 focus-visible:outline-amber-500">
                <div className="min-w-0"><h2 className="break-words font-semibold text-slate-900">{row.client_name}</h2><p className="mt-1 text-xs text-slate-500">{row.budget_number} · {new Date(row.created_at).toLocaleDateString("pt-BR")}</p></div>
                <div className="flex items-center gap-4"><strong className="text-emerald-700">{formatCurrency(row.grand_total)}</strong><span className="flex items-center gap-1 text-sm text-slate-600">Abrir <ArrowRight className="h-4 w-4" /></span></div>
              </Link>
              <Button variant="ghost" size="icon" aria-label={`Excluir orçamento de ${row.client_name}`} title="Excluir orçamento" disabled={deletingId === row.id} onClick={() => void removeBudget(row.id)} className="text-slate-500 hover:text-red-700"><Trash2 className="h-4 w-4" /></Button>
            </li>)}
          </ul>
          <nav aria-label="Paginação do histórico" className="flex items-center justify-between gap-3 pt-3"><Button variant="outline" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}><ArrowLeft className="h-4 w-4" /> Anterior</Button><span className="text-xs text-slate-500">Página {page} de {pages}</span><Button variant="outline" disabled={page >= pages} onClick={() => setPage((value) => value + 1)}>Próxima <ArrowRight className="h-4 w-4" /></Button></nav>
        </>}
      </div>
    </main>
  );
}
