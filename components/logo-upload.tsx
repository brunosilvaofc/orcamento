"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { X, Upload } from "lucide-react"

interface LogoUploadProps {
  logo: string | null
  onLogoChange: (logo: string | null) => void
}

export function LogoUpload({ logo, onLogoChange }: LogoUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState("")

  const handleFileSelect = (file: File) => {
    setError("")
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("Use uma imagem PNG, JPG ou WebP.")
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("A logo deve ter no máximo 2 MB.")
      return
    }
    if (file) {
      const reader = new FileReader()
      reader.onerror = () => setError("Não foi possível ler a imagem. Tente novamente.")
      reader.onload = (e) => {
        onLogoChange(e.target?.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      handleFileSelect(file)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      handleFileSelect(file)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const removeLogo = () => {
    onLogoChange(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  return (
    <Card className="border-dashed">
      <CardContent className="p-4">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleInputChange}
          className="hidden"
          id="logo-upload"
        />

        {error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
        {logo ? (
          <div className="flex items-center gap-4">
            <div className="relative w-20 h-20 rounded-lg overflow-hidden border bg-white flex items-center justify-center">
              <img
                src={logo}
                alt="Logo da empresa"
                className="max-w-full max-h-full object-contain"
              />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">Logo adicionada</p>
              <p className="text-xs text-muted-foreground">
                A logo aparecerá no cabeçalho do orçamento
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={removeLogo}
              aria-label="Remover logo"
              className="text-destructive hover:text-destructive hover:bg-destructive/10"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
        ) : (
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
            className={`
              flex flex-col items-center justify-center gap-3 p-6 rounded-lg cursor-pointer
              transition-colors duration-200
              ${isDragging 
                ? "bg-primary/10 border-2 border-[#FFB800] border-dashed" 
                : "hover:bg-muted/50"
              }
            `}
          >
            <div className="w-12 h-12 rounded-full bg-[#FFB800]/10 flex items-center justify-center">
              <Upload className="w-6 h-6 text-primary" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-foreground">
                Adicionar logo da empresa
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Arraste uma imagem ou clique para selecionar
              </p>
              <p className="text-xs text-muted-foreground">
                PNG, JPG ou WebP, até 2 MB (recomendado: 200x200px)
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
