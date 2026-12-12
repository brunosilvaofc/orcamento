"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, FileText, History, Loader2, LogOut, Menu, ShieldCheck, Zap } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { createClient } from "@/lib/supabase/client";

const menuItems = [
  { href: "/", label: "Novo orçamento", icon: Zap, isActive: (path: string) => path === "/" },
  { href: "/historico", label: "Histórico", icon: History, isActive: (path: string) => path === "/historico" || path.startsWith("/historico/") },
  { href: "/conta/privacidade", label: "Privacidade da conta", icon: ShieldCheck, isActive: (path: string) => path.startsWith("/conta/") },
  { href: "/privacidade", label: "Aviso de Privacidade", icon: FileText, isActive: (path: string) => path === "/privacidade" },
];

export function AccountMenu({ email }: { email: string }) {
  const pathname = usePathname();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    if (busy) return;
    setBusy(true);
    const { error } = await createClient().auth.signOut({ scope: "local" });
    if (error) {
      toast.error("Não foi possível sair. Tente novamente.");
      setBusy(false);
      return;
    }
    window.location.replace("/login");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label="Abrir menu da conta"
          className="group h-10 gap-2 rounded-xl border-white/60 bg-white/90 px-3 font-semibold text-slate-800 shadow-sm ring-1 ring-slate-900/5 backdrop-blur transition-all hover:bg-white hover:shadow-md focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          <Menu aria-hidden="true" className="h-4 w-4 text-slate-600 transition-transform group-hover:scale-105" />
          <span>Menu</span>
          <ChevronDown aria-hidden="true" className="h-3.5 w-3.5 text-slate-500 transition-transform group-data-[state=open]:rotate-180" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-64 rounded-2xl border-slate-200 p-2 shadow-xl shadow-slate-900/10">
        <DropdownMenuLabel className="px-3 py-2.5">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">Sua conta</span>
          <span className="mt-1 block truncate text-sm font-medium text-slate-800" title={email}>{email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="my-1.5" />
        <div className="space-y-0.5">
          {menuItems.map(({ href, label, icon: Icon, isActive }) => {
            const active = isActive(pathname);
            return (
              <DropdownMenuItem key={href} asChild>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`group/link flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 outline-none transition-colors ${active ? "bg-amber-50 font-semibold text-amber-950" : "text-slate-700 hover:bg-slate-50"}`}
                >
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${active ? "bg-white text-amber-700 shadow-sm" : "bg-slate-100 text-slate-600 group-hover/link:bg-white"}`}>
                    <Icon aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <span className="text-sm">{label}</span>
                  {active && <span aria-hidden="true" className="ml-auto h-1.5 w-1.5 rounded-full bg-amber-500" />}
                </Link>
              </DropdownMenuItem>
            );
          })}
        </div>
        <DropdownMenuSeparator className="my-1.5" />
        <DropdownMenuItem
          disabled={busy}
          onSelect={(event) => { event.preventDefault(); void signOut(); }}
          className="cursor-pointer rounded-xl px-3 py-2.5 text-red-700 focus:bg-red-50 focus:text-red-800"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-700">
            {busy ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <LogOut aria-hidden="true" className="h-4 w-4" />}
          </span>
          <span className="text-sm font-medium">{busy ? "Saindo…" : "Sair da conta"}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
