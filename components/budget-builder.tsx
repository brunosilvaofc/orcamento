"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AccountMenu } from "@/components/account-menu";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ServiceSelector } from "@/components/service-selector";
import { MaterialForm } from "@/components/material-form";
import { LogoUpload } from "@/components/logo-upload";
import { Spinner } from "@/components/ui/spinner";
import {
  Paintbrush,
  Zap,
  User,
  Wrench,
  Package,
  Plus, // <-- Adicionado de volta para consertar o ReferenceError!
  Trash2,
  FileText,
  Building2,
  AlignLeft,
  Settings2,
  Mail,
  MapPin,
  SlidersHorizontal,
  Loader2,
  QrCode,
  ChevronDown,
} from "lucide-react";
import { toast } from "react-toastify";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import {
  formatCurrency,
  generateId,
  type Budget,
  type BudgetService,
  type BudgetMaterial,
  type Client,
} from "@/lib/budget-types";
import {
  DEFAULT_USER_SETTINGS,
  type UserSettings,
} from "@/lib/user-settings-schema";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

function ColorPicker({
  color,
  onColorChange,
}: {
  color: string;
  onColorChange: (c: string) => void;
}) {
  const colors = [
    { name: "Azul", value: "from-blue-700 to-blue-500", bg: "bg-blue-600" },
    {
      name: "Verde",
      value: "from-emerald-700 to-emerald-500",
      bg: "bg-emerald-600",
    },
    { name: "Vermelho", value: "from-red-700 to-red-500", bg: "bg-red-600" },
    {
      name: "Laranja",
      value: "from-orange-600 to-orange-400",
      bg: "bg-orange-500",
    },
    { name: "Preto", value: "from-slate-900 to-slate-700", bg: "bg-slate-800" },
    {
      name: "Roxo",
      value: "from-purple-700 to-purple-500",
      bg: "bg-purple-600",
    },
    {
      name: "Amarelo",
      value: "from-primary to-[#FFD54F]",
      bg: "bg-primary",
    },
  ];

  return (
    <Card className="p-4 shadow-sm">
      <h2 className="font-semibold text-foreground flex items-center gap-2 mb-3 text-slate-800">
        <Paintbrush className="w-4 h-4 text-primary" />
        Cor do Tema do Orçamento
      </h2>
      <div className="flex flex-wrap gap-3">
        {colors.map((c) => (
          <button
            key={c.value}
            onClick={() => onColorChange(c.value)}
            className={`w-10 h-10 rounded-full border-2 transition-all ${
              color === c.value
                ? "scale-110 shadow-md ring-2 ring-primary ring-offset-2"
                : "border-transparent opacity-60 hover:opacity-100"
            } ${c.bg}`}
          />
        ))}
      </div>
    </Card>
  );
}

const BudgetPreview = dynamic(
  () => import("@/components/budget-preview").then((mod) => mod.BudgetPreview),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner />
      </div>
    ),
  },
);

type View = "main" | "services" | "materials" | "preview";

export function BudgetBuilder({
  email,
  userId,
}: {
  email: string;
  userId: string;
}) {
  const [isSaving, setIsSaving] = useState(false);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [settingsStatus, setSettingsStatus] = useState<
    "loading" | "saved" | "saving" | "error"
  >("loading");
  const [saveError, setSaveError] = useState("");
  const savingRef = useRef(false);
  const settingsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const settingsQueueRef = useRef<Promise<void>>(Promise.resolve());
  const persistedSettingsRef = useRef<string | null>(null);
  const persistedSettingsValueRef = useRef<UserSettings>(DEFAULT_USER_SETTINGS);
  const latestSettingsRef = useRef<UserSettings>(DEFAULT_USER_SETTINGS);
  const pendingSnapshot = useRef<{ signature: string; budget: Budget } | null>(
    null,
  );
  const [view, setView] = useState<View>("main");
  const [services, setServices] = useState<BudgetService[]>([]);
  const [materials, setMaterials] = useState<BudgetMaterial[]>([]);
  const [budget, setBudget] = useState<Budget | null>(null);
  const [logo, setLogo] = useState<string | null>(null);
  const [themeColor, setThemeColor] = useState<string>(
    "from-blue-700 to-blue-500",
  );

  // Estados da Empresa e Atividades
  const [companyName, setCompanyName] = useState("");
  const [companyDocType, setCompanyDocType] = useState<"cnpj" | "cpf">("cnpj");
  const [companyCNPJ, setCompanyCNPJ] = useState("");
  const [description, setDescription] = useState("");
  const [pixKeyType, setPixKeyType] =
    useState<UserSettings["pixKeyType"]>("cpf");
  const [pixKey, setPixKey] = useState("");
  const [pixMerchantName, setPixMerchantName] = useState("");
  const [pixMerchantCity, setPixMerchantCity] = useState("");
  const [pixOpen, setPixOpen] = useState(false);
  const [descriptionOpen, setDescriptionOpen] = useState(false);

  // Estados do Cliente Dinâmico
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientAddress, setClientAddress] = useState("");
  const [clientDocType, setClientDocType] = useState<"cpf" | "cnpj">("cpf");
  const [clientDocument, setClientDocument] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const currentSettings: UserSettings = {
    companyName,
    companyDocType,
    companyDocument: companyCNPJ,
    logo,
    themeColor: themeColor as UserSettings["themeColor"],
    pixKeyType,
    pixKey,
    pixMerchantName,
    pixMerchantCity,
  };
  const currentSettingsSignature = JSON.stringify(currentSettings);
  latestSettingsRef.current = currentSettings;

  useEffect(() => {
    const controller = new AbortController();
    async function loadSettings() {
      try {
        const response = await fetch("/api/settings", {
          cache: "no-store",
          signal: controller.signal,
          headers: { "X-Expected-User-Id": userId },
        });
        if (response.status === 401) {
          window.location.replace("/login");
          return;
        }
        if (!response.ok)
          throw new Error(
            "Não foi possível carregar os dados salvos da empresa.",
          );
        const settings = (await response.json()) as UserSettings;
        setCompanyName(settings.companyName);
        setCompanyDocType(settings.companyDocType);
        setCompanyCNPJ(settings.companyDocument);
        setLogo(settings.logo);
        setThemeColor(settings.themeColor);
        setPixKeyType(settings.pixKeyType);
        setPixKey(settings.pixKey);
        setPixMerchantName(settings.pixMerchantName);
        setPixMerchantCity(settings.pixMerchantCity);
        latestSettingsRef.current = settings;
        persistedSettingsValueRef.current = settings;
        persistedSettingsRef.current = JSON.stringify(settings);
        setSettingsStatus("saved");
      } catch {
        if (!controller.signal.aborted) {
          persistedSettingsRef.current = JSON.stringify(DEFAULT_USER_SETTINGS);
          persistedSettingsValueRef.current = DEFAULT_USER_SETTINGS;
          setSettingsStatus("error");
        }
      } finally {
        if (!controller.signal.aborted) setSettingsLoaded(true);
      }
    }
    void loadSettings();
    return () => controller.abort();
  }, [userId]);

  const persistSettings = useCallback(
    (settings: UserSettings) => {
      const signature = JSON.stringify(settings);
      const task = settingsQueueRef.current
        .catch(() => undefined)
        .then(async () => {
          if (signature === persistedSettingsRef.current) return;
          setSettingsStatus("saving");
          const patch: Partial<UserSettings> = {};
          for (const key of Object.keys(settings) as (keyof UserSettings)[]) {
            if (settings[key] !== persistedSettingsValueRef.current[key]) {
              Object.assign(patch, { [key]: settings[key] });
            }
          }
          const response = await fetch("/api/settings", {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              "X-Expected-User-Id": userId,
            },
            body: JSON.stringify(patch),
          });
          if (response.status === 401) {
            window.location.replace("/login");
            throw new Error(
              "Sua sessão mudou. Entre novamente para continuar.",
            );
          }
          if (!response.ok)
            throw new Error("Não foi possível salvar os dados da empresa.");
          persistedSettingsValueRef.current = settings;
          persistedSettingsRef.current = signature;
          if (JSON.stringify(latestSettingsRef.current) === signature)
            setSettingsStatus("saved");
        });
      settingsQueueRef.current = task;
      return task.catch(() => {
        if (JSON.stringify(latestSettingsRef.current) === signature)
          setSettingsStatus("error");
      });
    },
    [userId],
  );

  useEffect(() => {
    if (
      !settingsLoaded ||
      currentSettingsSignature === persistedSettingsRef.current
    )
      return;
    if (settingsTimerRef.current) clearTimeout(settingsTimerRef.current);
    settingsTimerRef.current = setTimeout(() => {
      void persistSettings(currentSettings);
    }, 700);
    return () => {
      if (settingsTimerRef.current) clearTimeout(settingsTimerRef.current);
    };
  }, [
    settingsLoaded,
    currentSettingsSignature,
    companyName,
    companyDocType,
    companyCNPJ,
    logo,
    themeColor,
    pixKeyType,
    pixKey,
    pixMerchantName,
    pixMerchantCity,
    persistSettings,
  ]);

  const servicesTotal = services.reduce((sum, s) => sum + s.total, 0);
  const materialsTotal = materials.reduce((sum, m) => sum + m.total, 0);
  const grandTotal = servicesTotal + materialsTotal;

  // Funções de Máscaras Automáticas
  const formatPhone = (value: string) => {
    const numbers = value.replace(/\D/g, "");
    if (numbers.length <= 2) return numbers;
    if (numbers.length <= 7)
      return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`;
    if (numbers.length <= 11)
      return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7)}`;
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7, 11)}`;
  };

  const formatCPF = (value: string) => {
    const numbers = value.replace(/\D/g, "");
    if (numbers.length <= 3) return numbers;
    if (numbers.length <= 6)
      return `${numbers.slice(0, 3)}.${numbers.slice(3)}`;
    if (numbers.length <= 9)
      return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6)}`;
    return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6, 9)}-${numbers.slice(9, 11)}`;
  };

  const formatCNPJ = (value: string) => {
    const numbers = value.replace(/\D/g, "");
    if (numbers.length <= 2) return numbers;
    if (numbers.length <= 5)
      return `${numbers.slice(0, 2)}.${numbers.slice(2)}`;
    if (numbers.length <= 8)
      return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5)}`;
    if (numbers.length <= 12)
      return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5, 8)}/${numbers.slice(8)}`;
    return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5, 8)}/${numbers.slice(8, 12)}-${numbers.slice(12, 14)}`;
  };

  const handleGenerateBudget = async () => {
    if (
      savingRef.current ||
      !clientName.trim() ||
      !clientPhone.trim() ||
      !services.length
    )
      return;
    const normalizedPixName = (
      pixMerchantName.trim() || companyName.trim()
    ).slice(0, 25);
    if (pixKey.trim() && (!normalizedPixName || !pixMerchantCity.trim())) {
      toast.error(
        "Complete o nome do recebedor e a cidade no cadastro Pix, ou apague a chave para não incluir Pix neste orçamento.",
      );
      return;
    }
    savingRef.current = true;
    setIsSaving(true);
    setSaveError("");

    if (settingsTimerRef.current) clearTimeout(settingsTimerRef.current);
    await persistSettings(latestSettingsRef.current);

    const clientData: Client = {
      name: clientName.trim(),
      phone: clientPhone.trim(),
      email: clientEmail.trim() || undefined,
      address: clientAddress.trim() || undefined,
      document: clientDocument.trim() || undefined,
    };

    let newBudget: Budget = {
      id: `${new Date().getFullYear()}${(new Date().getMonth() + 1).toString().padStart(2, "0")}-${generateId()}`,
      date: new Date(),
      client: clientData,
      services,
      materials,
      servicesTotal,
      materialsTotal,
      grandTotal,
      warranty: "90 dias",
      validity: "7 dias",
      paymentMethods: "Dinheiro / Cartão de Crédito / PIX",
      companyName,
      companyCNPJ,
      description,
      ...(pixKey.trim()
        ? {
            pixPayment: {
              keyType: pixKeyType,
              key: pixKey.trim(),
              merchantName: normalizedPixName,
              merchantCity: pixMerchantCity.trim(),
            },
          }
        : {}),
    };
    const signature = JSON.stringify({
      ...newBudget,
      id: undefined,
      date: undefined,
      logo,
      themeColor,
    });
    if (pendingSnapshot.current?.signature === signature) {
      newBudget = pendingSnapshot.current.budget;
    } else {
      pendingSnapshot.current = { signature, budget: newBudget };
    }

    try {
      const response = await fetch("/api/budgets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Expected-User-Id": userId,
        },
        body: JSON.stringify({ budget: newBudget, logo, themeColor }),
      });
      if (response.status === 401) {
        window.location.replace("/login");
        return;
      }
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          result.error ||
            "Não foi possível salvar o orçamento. Tente novamente.",
        );
      setBudget(newBudget);
      setView("preview");
      toast.success("Orçamento criado e salvo no histórico.");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Não foi possível salvar. Verifique sua conexão e tente novamente.";
      setSaveError(message);
      toast.error(message);
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  const handleNewBudget = () => {
    pendingSnapshot.current = null;
    setSaveError("");
    setServices([]);
    setMaterials([]);
    setBudget(null);
    setDescription("");
    setClientName("");
    setClientPhone("");
    setClientEmail("");
    setClientAddress("");
    setClientDocument("");
    setView("main");
  };

  if (view === "services") {
    return (
      <ServiceSelector
        onAddServices={(newServices) => {
          setServices([...services, ...newServices]);
          setView("main");
        }}
        onClose={() => setView("main")}
      />
    );
  }

  if (view === "materials")
    return (
      <MaterialForm
        onAddMaterial={(m) => {
          setMaterials([...materials, m]);
          setView("main");
        }}
        onClose={() => setView("main")}
      />
    );

  if (view === "preview" && budget) {
    return (
      <BudgetPreview
        budget={budget}
        onClose={() => setView("main")}
        onNewBudget={handleNewBudget}
        logo={logo}
        themeColor={themeColor}
      />
    );
  }

  if (!settingsLoaded) {
    return (
      <main
        role="status"
        className="flex min-h-screen items-center justify-center gap-2 text-slate-600"
      >
        <Loader2 className="h-5 w-5 animate-spin" /> Carregando os dados da
        empresa…
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50/50">
      <header className="bg-primary text-primary-foreground p-6 pb-12">
        <div className="max-w-2xl mx-auto flex flex-wrap items-center justify-between gap-3 text-slate-950">
          <div className="flex items-center gap-2 min-w-0">
            <Zap className="w-7 h-7 shrink-0" />
            <div className="min-w-0">
              <h1 className="font-bold">Novo orçamento</h1>
            </div>
          </div>
          <AccountMenu email={email} />
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 -mt-8 space-y-4">
        <Card className="p-4 shadow-sm">
          <LogoUpload logo={logo} onLogoChange={setLogo} />
          <p
            aria-live="polite"
            className={`mt-2 text-xs ${settingsStatus === "error" ? "text-red-700" : "text-slate-500"}`}
          >
            {settingsStatus === "saving"
              ? "Salvando os dados da sua conta…"
              : settingsStatus === "error"
                ? "Não foi possível sincronizar os dados da sua conta. Verifique a conexão e a configuração do banco."
                : "Logo, identificação, Pix e cor ficam salvos na sua conta automaticamente."}
          </p>
        </Card>

        {/* Dados da Empresa */}
        <Card className="p-4 shadow-sm">
          <h2 className="font-semibold flex items-center gap-2 mb-3 text-slate-800">
            <Building2 className="w-4 h-4 text-primary" /> Identificação da
            Empresa
          </h2>
          <div className="flex flex-col gap-3">
            <Input
              placeholder="Nome da Empresa / Profissional"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
            />
            <div className="flex gap-2">
              <div className="w-32">
                <Select
                  value={companyDocType}
                  onValueChange={(val: "cnpj" | "cpf") => {
                    setCompanyDocType(val);
                    setCompanyCNPJ("");
                  }}
                >
                  <SelectTrigger className="bg-background border-slate-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cnpj">CNPJ</SelectItem>
                    <SelectItem value="cpf">CPF</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1">
                <Input
                  placeholder={
                    companyDocType === "cnpj"
                      ? "00.000.000/0000-00"
                      : "000.000.000-00"
                  }
                  value={companyCNPJ}
                  onChange={(e) =>
                    setCompanyCNPJ(
                      companyDocType === "cnpj"
                        ? formatCNPJ(e.target.value)
                        : formatCPF(e.target.value),
                    )
                  }
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Identificação Dinâmica do Cliente */}
        <Card className="p-4 shadow-sm space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-semibold flex items-center gap-2 text-slate-800">
                <User className="w-4 h-4 text-primary" /> Dados do Cliente{" "}
                <span className="font-medium text-[12px] text-destructive">
                  (Obrigatório)
                </span>
              </h2>
              <p className="max-w-md text-xs leading-5 text-slate-500">
                Inclua apenas os dados necessários para este orçamento. Você é
                responsável por informar seu cliente e ter uma base legal para
                registrar os dados dele.
              </p>
            </div>

            {/* Modal para Dados Opcionais */}
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 gap-1.5 text-slate-600 hover:text-primary hover:bg-slate-100"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span className="text-xs font-semibold">Mais Dados</span>
                  {(clientEmail || clientAddress || clientDocument) && (
                    <span className="w-2 h-2 rounded-full bg-primary" />
                  )}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 text-base font-bold">
                    <Settings2 className="w-4 h-4 text-primary" /> Dados
                    Adicionais do Cliente
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-2">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="email"
                      className="flex items-center gap-1.5 text-xs text-slate-600"
                    >
                      <Mail className="w-3.5 h-3.5" /> E-mail (Opcional)
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="exemplo@email.com"
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="address"
                      className="flex items-center gap-1.5 text-xs text-slate-600"
                    >
                      <MapPin className="w-3.5 h-3.5" /> Endereço (Opcional)
                    </Label>
                    <Input
                      id="address"
                      placeholder="Rua, número, bairro..."
                      value={clientAddress}
                      onChange={(e) => setClientAddress(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="flex items-center gap-1.5 text-xs text-slate-600 mb-1">
                      <FileText className="w-3.5 h-3.5" /> Documento (Opcional)
                    </Label>
                    <div className="flex gap-2">
                      <div className="w-28">
                        <Select
                          value={clientDocType}
                          onValueChange={(val: "cpf" | "cnpj") => {
                            setClientDocType(val);
                            setClientDocument("");
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="cpf">CPF</SelectItem>
                            <SelectItem value="cnpj">CNPJ</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Input
                        placeholder={
                          clientDocType === "cpf"
                            ? "000.000.000-00"
                            : "00.000.000/0000-00"
                        }
                        value={clientDocument}
                        onChange={(e) =>
                          setClientDocument(
                            clientDocType === "cpf"
                              ? formatCPF(e.target.value)
                              : formatCNPJ(e.target.value),
                          )
                        }
                        className="flex-1"
                      />
                    </div>
                  </div>
                  <Button
                    onClick={() => setIsModalOpen(false)}
                    className="w-full mt-2 font-semibold"
                  >
                    Confirmar Dados
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Campos Principais Visíveis Diretamente */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              placeholder="Nome completo do cliente"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              required
            />
            <Input
              placeholder="Telefone / Celular com DDD"
              type="tel"
              value={clientPhone}
              onChange={(e) => setClientPhone(formatPhone(e.target.value))}
              required
            />
          </div>
        </Card>

        {/* PIX */}
        <Card className="p-0 shadow-sm">
          <Collapsible open={pixOpen} onOpenChange={setPixOpen}>
            <CollapsibleTrigger asChild>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 rounded-lg p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <span className="flex items-center gap-2 font-semibold text-slate-800">
                  <QrCode className="h-4 w-4 text-primary" /> Pix no orçamento
                  (opcional)
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${pixOpen ? "rotate-180" : ""}`}
                />
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-3 border-t px-4 pb-4 pt-3">
              <p className="text-xs leading-5 text-slate-600">
                A chave fica salva na sua conta. O QR Code estático será gerado
                neste aparelho e incluído no PDF sem valor definido. O cliente
                informa o valor ao pagar.
              </p>
              <div className="space-y-1.5">
                <Label htmlFor="pix-key-type">Tipo da chave</Label>
                <Select
                  value={pixKeyType}
                  onValueChange={(value: UserSettings["pixKeyType"]) =>
                    setPixKeyType(value)
                  }
                >
                  <SelectTrigger id="pix-key-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cpf">CPF</SelectItem>
                    <SelectItem value="cnpj">CNPJ</SelectItem>
                    <SelectItem value="email">E-mail</SelectItem>
                    <SelectItem value="phone">Telefone</SelectItem>
                    <SelectItem value="random">Aleatória (EVP)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pix-key">Chave Pix</Label>
                <Input
                  id="pix-key"
                  value={pixKey}
                  maxLength={77}
                  onChange={(event) => setPixKey(event.target.value)}
                  placeholder={
                    pixKeyType === "email"
                      ? "voce@exemplo.com"
                      : "Digite sua chave Pix"
                  }
                  autoComplete="off"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="pix-merchant-name">Nome do recebedor</Label>
                  <Input
                    id="pix-merchant-name"
                    value={pixMerchantName}
                    maxLength={25}
                    onChange={(event) => setPixMerchantName(event.target.value)}
                    placeholder={companyName || "Nome como aparece no banco"}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pix-merchant-city">Cidade do recebedor</Label>
                  <Input
                    id="pix-merchant-city"
                    value={pixMerchantCity}
                    maxLength={15}
                    onChange={(event) => setPixMerchantCity(event.target.value)}
                    placeholder="Ex.: SAO PAULO"
                  />
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Confira os dados e faça um pagamento de teste. O QR é estático e
                não confirma se a chave está ativa.
              </p>
            </CollapsibleContent>
          </Collapsible>
        </Card>

        {/* Descrição das Atividades */}
        <Card className="p-0 shadow-sm">
          <Collapsible open={descriptionOpen} onOpenChange={setDescriptionOpen}>
            <CollapsibleTrigger asChild>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 rounded-lg p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <span className="flex items-center gap-2 font-semibold text-slate-800">
                  <AlignLeft className="h-4 w-4 text-primary" /> Descrição das
                  Atividades
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${descriptionOpen ? "rotate-180" : ""}`}
                />
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent className="border-t p-4 pt-3">
              <Textarea
                placeholder="Descreva brevemente o que será realizado..."
                className="min-h-[100px]"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </CollapsibleContent>
          </Collapsible>
        </Card>

        <ColorPicker color={themeColor} onColorChange={setThemeColor} />

        {/* Serviços */}
        <Card className="p-4 shadow-sm">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-semibold flex items-center gap-2 text-slate-800">
              <Wrench className="w-4 h-4 text-primary" /> Serviços{" "}
              <span className="font-medium text-[12px] text-destructive">
                (Obrigatório)
              </span>
            </h2>
            <span className="text-accent font-bold">
              {formatCurrency(servicesTotal)}
            </span>
          </div>
          <div className="space-y-2">
            {services.map((s, index) => (
              <div
                key={s.id || `service-${index}`}
                className="flex justify-between items-center text-sm p-3 bg-slate-50 rounded-lg"
              >
                <span className="font-medium text-slate-700">{s.name}</span>
                <button
                  onClick={() =>
                    setServices(services.filter((i) => i.id !== s.id))
                  }
                >
                  <Trash2 className="w-4 h-4 text-destructive" />
                </button>
              </div>
            ))}
          </div>
          <Button
            variant="outline"
            className="w-full mt-3 border-dashed"
            onClick={() => setView("services")}
          >
            <Plus className="mr-2 h-4 w-4" /> Adicionar Serviço
          </Button>
        </Card>

        {/* Materiais */}
        <Card className="p-4 shadow-sm">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-semibold flex items-center gap-2 text-slate-800">
              <Package className="w-4 h-4 text-primary" /> Materiais
            </h2>
            <span className="text-accent font-bold">
              {formatCurrency(materialsTotal)}
            </span>
          </div>
          <div className="space-y-2">
            {materials.map((m) => (
              <div
                key={m.id}
                className="flex justify-between items-center text-sm p-3 bg-slate-50 rounded-lg"
              >
                <span className="font-medium text-slate-700">{m.name}</span>
                <button
                  onClick={() =>
                    setMaterials(materials.filter((i) => i.id !== m.id))
                  }
                >
                  <Trash2 className="w-4 h-4 text-destructive" />
                </button>
              </div>
            ))}
          </div>
          <Button
            variant="outline"
            className="w-full mt-3 border-dashed"
            onClick={() => setView("materials")}
          >
            <Plus className="mr-2 h-4 w-4" /> Adicionar Material
          </Button>
        </Card>

        {/* Botão de Ação */}
        <div className="pt-4 mt-3 mb-8">
          {saveError && (
            <p
              role="alert"
              className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            >
              {saveError}
            </p>
          )}
          <Button
            className="w-full h-12 text-lg shadow-lg"
            disabled={
              isSaving ||
              !clientName.trim() ||
              !clientPhone.trim() ||
              services.length === 0
            }
            onClick={handleGenerateBudget}
          >
            {isSaving ? (
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            ) : (
              <FileText className="mr-2 h-5 w-5" />
            )}
            {isSaving ? "Salvando orçamento…" : "Gerar Orçamento"}
          </Button>
          <p className="mt-2 text-center text-xs text-slate-500">
            Ao gerar, o orçamento será salvo no seu histórico.
          </p>
        </div>
      </div>
    </main>
  );
}
