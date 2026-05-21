"use client"

import { useState, useMemo } from "react"
import { Plus, Trash2, CheckCircle2, Wrench, Sparkles, LayoutGrid, FilePlus2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { services, categories } from "@/lib/services-data"
import { formatCurrency, generateId, type BudgetService } from "@/lib/budget-types"
import { toast } from "react-toastify"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface ServiceSelectorProps {
  onAddServices: (services: BudgetService[]) => void
  onClose: () => void
}

type Mode = "create" | "catalog"

// Definição das Macro-Categorias do topo
const MACRO_CATEGORIES = ["Elétrica", "Hidráulica"]

export function ServiceSelector({ onAddServices, onClose }: ServiceSelectorProps) {
  // Controle de Abas / Modos no topo
  const [activeMode, setActiveMode] = useState<Mode>("create")

  // Estado para Cadastro Manual
  const [manualName, setManualName] = useState("")
  const [manualPrice, setManualPrice] = useState("")
  const [manualQty, setManualQty] = useState(1)

  // Estado para filtros do Catálogo - Inicia direto em "Elétrica"
  const [selectedMacro, setSelectedMacro] = useState<string>("Elétrica") 
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>("all") 
  const [search, setSearch] = useState("")
  
  const [catalogQuantities, setCatalogQuantities] = useState<Record<string, number>>({})
  const [catalogPrices, setCatalogPrices] = useState<Record<string, string>>({})

  // Lista unificada em tempo real (Rascunho)
  const [pendingServices, setPendingServices] = useState<BudgetService[]>([])

  // Altera a macro-categoria e limpa o select de tipos abaixo
  const handleMacroChange = (macro: string) => {
    setSelectedMacro(macro)
    setSelectedSubCategory("all")
  }

  // Descobre quais subcategorias existem de acordo com o botão do topo selecionado
  const dynamicSubCategories = useMemo(() => {
    if (selectedMacro === "Elétrica") {
      // Mostra apenas as categorias que pertencem à lista de Elétrica
      return categories
    }

    if (selectedMacro === "Hidráulica") {
      // Mostra categorias que NÃO estão na lista de Elétrica
      const types = services
        .filter(s => !categories.includes(s.category))
        .map(s => s.category)
      return Array.from(new Set(types)).filter(Boolean)
    }

    return []
  }, [selectedMacro])

  // Filtro definitivo do catálogo baseado nas seleções do usuário
  const filteredCatalog = useMemo(() => {
    let filtered = services

    // Oculta itens que já estão adicionados na lista temporária para evitar duplicações
    filtered = filtered.filter(
      (s) => !pendingServices.some(ps => ps.name.toLowerCase() === s.name.toLowerCase())
    )

    // 1. Filtragem por Macro-Categoria (Botões do Topo)
    if (selectedMacro === "Elétrica") {
      filtered = filtered.filter((s) => categories.includes(s.category))
    } else if (selectedMacro === "Hidráulica") {
      filtered = filtered.filter((s) => !categories.includes(s.category))
    }

    // 2. Filtragem pelo Tipo de Serviço Específico (Select Dropdown)
    if (selectedSubCategory !== "all") {
      filtered = filtered.filter((s) => s.category === selectedSubCategory)
    }

    // 3. Filtragem pela Barra de Busca por Texto
    if (search.trim()) {
      const searchLower = search.toLowerCase()
      filtered = filtered.filter((s) => s.name.toLowerCase().includes(searchLower))
    }

    return filtered
  }, [search, selectedMacro, selectedSubCategory, pendingServices])

  // Inserção na lista atual
  const addServiceToList = (name: string, rawPrice: string | number, qty: number, serviceId?: string) => {
    const parsedPrice = typeof rawPrice === "string" ? parseFloat(rawPrice) : rawPrice
    
    if (!name.trim()) {
      toast.error("Por favor, informe o nome do serviço.")
      return
    }
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      toast.error("Por favor, informe um valor válido.")
      return
    }

    const newService: BudgetService = {
      id: generateId(),
      name: name.trim(),
      unitPrice: parsedPrice,
      quantity: qty,
      total: parsedPrice * qty,
    }

    setPendingServices(prev => [newService, ...prev])
    toast.success(`${name} adicionado à lista!`)

    if (serviceId) {
      setCatalogQuantities(prev => { const n = { ...prev }; delete n[serviceId]; return n })
      setCatalogPrices(prev => { const n = { ...prev }; delete n[serviceId]; return n })
    } else {
      setManualName("")
      setManualPrice("")
      setManualQty(1)
    }
  }

  const removePending = (id: string) => {
    setPendingServices(prev => prev.filter(s => s.id !== id))
  }

  const handleFinish = () => {
    if (pendingServices.length > 0) {
      onAddServices(pendingServices)
      onClose()
    }
  }

  return (
    <div className="flex flex-col h-screen bg-slate-50/50 relative">
      
      {/* HEADER FIXO */}
      <div className="sticky top-0 bg-background z-20 p-4 border-b border-border shadow-sm space-y-4">
        <div className="flex items-center gap-2 max-w-2xl mx-auto w-full">
          <Button variant="ghost" size="sm" onClick={onClose} className="text-muted-foreground hover:text-foreground">
            ← Voltar
          </Button>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Wrench className="w-5 h-5 text-primary" /> Gerenciar Serviços
          </h2>
        </div>

        {/* ALTERNADOR DE MODO (BOTÕES NO TOPO) */}
        <div className="grid grid-cols-2 gap-2 max-w-2xl mx-auto w-full p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveMode("create")}
            className={`flex items-center justify-center gap-2 py-2.5 text-sm font-bold rounded-lg transition-all ${
              activeMode === "create" 
                ? "bg-background text-primary shadow-sm" 
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FilePlus2 className="w-4 h-4" /> Cadastrar Novo
          </button>
          <button
            type="button"
            onClick={() => setActiveMode("catalog")}
            className={`flex items-center justify-center gap-2 py-2.5 text-sm font-bold rounded-lg transition-all ${
              activeMode === "catalog" 
                ? "bg-background text-primary shadow-sm" 
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <LayoutGrid className="w-4 h-4" /> Catálogo de Serviços
          </button>
        </div>
      </div>

      {/* ÁREA DE CONTEÚDO DINÂMICA */}
      <div className="flex-1 overflow-auto p-4 space-y-5 pb-36 max-w-2xl mx-auto w-full">
        
        {/* MODO 1: CADASTRAR NOVO SERVIÇO */}
        {activeMode === "create" && (
          <Card className="p-5 border-slate-200 shadow-md bg-background space-y-4 animate-in fade-in duration-150">
            <div className="flex items-center gap-2 border-b pb-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <h3 className="font-bold text-sm text-slate-800">Novo Serviço Personalizado</h3>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground block mb-1">NOME DO SERVIÇO</label>
                <Input 
                  placeholder="Ex: Instalação de fiação geral..." 
                  value={manualName} 
                  onChange={(e) => setManualName(e.target.value)} 
                  className="h-10 border-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground block mb-1">VALOR</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-medium">R$</span>
                    <Input 
                      type="number" 
                      step="0.01"
                      placeholder="0,00" 
                      value={manualPrice} 
                      onChange={(e) => setManualPrice(e.target.value)} 
                      className="pl-9 h-10 border-slate-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-muted-foreground block mb-1">QUANTIDADE</label>
                  <div className="flex items-center border border-slate-200 rounded-lg h-10 bg-slate-50/50 overflow-hidden">
                    <button 
                      type="button"
                      onClick={() => setManualQty(q => Math.max(1, q - 1))} 
                      className="flex-1 h-full hover:bg-slate-100 font-bold text-slate-500 border-r"
                    >
                      -
                    </button>
                    <span className="w-12 text-center font-bold text-sm text-slate-700">{manualQty}</span>
                    <button 
                      type="button"
                      onClick={() => setManualQty(q => q + 1)} 
                      className="flex-1 h-full hover:bg-slate-100 font-bold text-slate-500 border-l"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              <Button
                className="w-full h-10 bg-primary hover:bg-primary/90 font-semibold"
                disabled={!manualName.trim() || !manualPrice}
                onClick={() => addServiceToList(manualName, manualPrice, manualQty)}
              >
                <Plus className="w-4 h-4 mr-1.5" /> Adicionar na Lista
              </Button>
            </div>
          </Card>
        )}

        {/* MODO 2: CATÁLOGO DE SERVIÇOS PREDEFINIDOS */}
        {activeMode === "catalog" && (
          <div className="space-y-4 animate-in fade-in duration-150">
            
            {/* CARD 1: Tags de Macro-Categorias (Elétrica, Hidráulica...) */}
            <div className="grid grid-cols-2 gap-1.5 bg-background p-1.5 border rounded-xl shadow-sm">
              {MACRO_CATEGORIES.map((macro) => (
                <button
                  key={macro}
                  type="button"
                  onClick={() => handleMacroChange(macro)}
                  className={`py-2 text-xs font-bold rounded-lg transition-colors uppercase tracking-wider text-center ${
                    selectedMacro === macro ? "bg-primary text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {macro}
                </button>
              ))}
            </div>

            {/* Select para selecionar o tipo de serviço específico */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide px-0.5">
                Tipo de Serviço ({selectedMacro})
              </label>
              <Select value={selectedSubCategory} onValueChange={setSelectedSubCategory}>
                <SelectTrigger className="w-full h-10 bg-background border-slate-200 text-sm text-slate-700">
                  <SelectValue placeholder="Selecione o tipo específico (Ex: Iluminação...)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os tipos de {selectedMacro}</SelectItem>
                  {dynamicSubCategories.map((sub) => (
                    <SelectItem key={sub} value={sub}>{sub}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Barra de Busca por Nome */}
            <Input
              placeholder="Filtrar por nome do serviço..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 bg-background border-slate-200"
            />

            {/* Lista de Itens Filtrados do Catálogo */}
            <div className="space-y-3">
              {filteredCatalog.map((service) => {
                const qty = catalogQuantities[service.id] || 1
                const currentPrice = catalogPrices[service.id] !== undefined 
                  ? catalogPrices[service.id] 
                  : service.avgPrice.toString()

                return (
                  <Card key={service.id} className="p-4 border-slate-200 bg-background space-y-3 shadow-sm">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[9px] font-extrabold text-primary bg-primary/10 px-2 py-0.5 rounded-full uppercase tracking-wider">
                          {service.category}
                        </span>
                        <h4 className="font-semibold text-slate-800 text-sm mt-1.5">{service.name}</h4>
                      </div>
                    </div>

                    {/* Bloco de Preço Mín / Máx e Campo Editável */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end border-t pt-2.5">
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-[10px] font-bold text-muted-foreground uppercase">Preço (Editável)</label>
                          <div className="flex gap-1.5 text-[10px] font-bold">
                            <button 
                              type="button"
                              onClick={() => setCatalogPrices(prev => ({ ...prev, [service.id]: service.minPrice.toString() }))}
                              className="text-slate-500 hover:text-primary transition-colors"
                            >
                              Mín: {formatCurrency(service.minPrice)}
                            </button>
                            <span className="text-slate-300">|</span>
                            <button 
                              type="button"
                              onClick={() => setCatalogPrices(prev => ({ ...prev, [service.id]: service.maxPrice.toString() }))}
                              className="text-slate-500 hover:text-primary transition-colors"
                            >
                              Máx: {formatCurrency(service.maxPrice)}
                            </button>
                          </div>
                        </div>

                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">R$</span>
                          <Input
                            type="number"
                            step="0.01"
                            value={currentPrice}
                            onChange={(e) => setCatalogPrices(prev => ({ ...prev, [service.id]: e.target.value }))}
                            className="pl-8 h-9 border-slate-200 text-sm text-slate-700 font-medium"
                          />
                        </div>
                      </div>

                      {/* Seletor de Qtd e Inserção */}
                      <div className="flex items-center gap-2 justify-between">
                        <div className="flex items-center border border-slate-200 bg-slate-50/50 rounded-lg h-9 overflow-hidden flex-1 sm:flex-initial">
                          <button 
                            type="button"
                            onClick={() => setCatalogQuantities(prev => ({ ...prev, [service.id]: Math.max(1, qty - 1) }))} 
                            className="px-3 h-full hover:bg-slate-100 text-slate-500 font-bold border-r"
                          >
                            -
                          </button>
                          <span className="px-3 font-bold text-sm text-slate-700 min-w-[32px] text-center">{qty}</span>
                          <button 
                            type="button"
                            onClick={() => setCatalogQuantities(prev => ({ ...prev, [service.id]: qty + 1 }))} 
                            className="px-3 h-full hover:bg-slate-100 text-slate-500 font-bold border-l"
                          >
                            +
                          </button>
                        </div>

                        <Button 
                          size="sm" 
                          className="h-9 bg-slate-900 hover:bg-slate-800 text-white font-semibold px-4 shadow-sm" 
                          onClick={() => addServiceToList(service.name, currentPrice, qty, service.id)}
                        >
                          Adicionar
                        </Button>
                      </div>
                    </div>
                  </Card>
                )
              })}

              {filteredCatalog.length === 0 && (
                <p className="text-center text-xs text-muted-foreground py-6">
                  Nenhum serviço disponível ou encontrado para os filtros selecionados.
                </p>
              )}
            </div>
          </div>
        )}

        {/* LISTA FIXA EM TEMPO REAL (RASCUNHO DO QUE ESTÁ SENDO ADICIONADO) */}
        {pendingServices.length > 0 && (
          <Card className="p-4 border-emerald-200 bg-emerald-50/20 space-y-3 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Serviços no Orçamento Atual ({pendingServices.length})
            </h3>
            <div className="space-y-2 max-h-[250px] overflow-auto pr-1">
              {pendingServices.map((ps) => (
                <div key={ps.id} className="flex items-center justify-between bg-background p-3 rounded-lg border border-slate-100 shadow-sm text-sm">
                  <div className="flex-1 pr-3">
                    <p className="font-semibold text-slate-800 uppercase text-xs tracking-wide line-clamp-1">{ps.name}</p>
                    <p className="text-muted-foreground text-xs mt-0.5">
                      {ps.quantity}x {formatCurrency(ps.unitPrice)} — <span className="font-bold text-slate-700">{formatCurrency(ps.total)}</span>
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => removePending(ps.id)} className="text-destructive hover:bg-destructive/5 hover:text-destructive h-8 w-8">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        )}

      </div>

      {/* BOTÃO FLUTUANTE DE CONCLUSÃO */}
      {pendingServices.length > 0 && (
        <div className="fixed bottom-6 left-0 right-0 px-6 z-30 max-w-md mx-auto">
          <Button 
            onClick={handleFinish}
            className="w-full h-14 shadow-2xl rounded-full text-base font-bold gap-2 border-4 border-background bg-primary hover:bg-primary/95 text-primary-foreground tracking-wide transition-transform active:scale-95"
          >
            Concluir e Inserir ({pendingServices.length})
          </Button>
        </div>
      )}
    </div>
  )
}