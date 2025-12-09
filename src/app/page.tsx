'use client'

import { useState } from "react"
import { uploadInvoice } from "./actions"
import { Button } from "@/src/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/src/components/ui/card"
import { Input } from "@/src/components/ui/input"
import { Label } from "@/src/components/ui/label"
import { Badge } from "@/src/components/ui/badge"
import { Separator } from "@/src/components/ui/separator"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/src/components/ui/table"
import { Upload, FileText, Loader2, CheckCircle, RefreshCcw, AlertTriangle } from "lucide-react"
import { toast } from "sonner"

export default function Home() {
  const [isUploading, setIsUploading] = useState(false)
  const [invoiceData, setInvoiceData] = useState<any>(null) // Aquí guardamos el resultado de la IA

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    const formData = new FormData()
    formData.append('file', file)

    try {
      const result = await uploadInvoice(formData)

      if (result.success && result.data) {
        toast.success("¡Factura analizada!")
        setInvoiceData(result.data) // Guardamos los datos para mostrarlos
      } else {
        toast.error("Error", { description: result.error })
      }
    } catch (error) {
      toast.error("Error inesperado")
    } finally {
      setIsUploading(false)
    }
  }

  // Función para resetear y subir otra
  const handleReset = () => {
    setInvoiceData(null)
    setIsUploading(false)
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-4 font-sans">
      <div className="mb-8 text-center space-y-2">
        <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
          Auditor de Facturas <span className="text-blue-600">IA</span>
        </h1>
        <p className="text-lg text-gray-600">
          {invoiceData ? "Análisis completado con éxito." : "Detecta sobrecostes ocultos en segundos."}
        </p>
      </div>

      {/* VISTA 1: SUBIR ARCHIVO (Se muestra si NO tenemos datos) */}
      {!invoiceData && (
        <Card className="w-full max-w-md shadow-xl border-gray-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-600" />
              Analizar Documento
            </CardTitle>
            <CardDescription>Sube tu factura o ticket (Imagen) para auditarla.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid w-full max-w-sm items-center gap-1.5">
              <div className="relative flex w-full items-center justify-center rounded-md border-2 border-dashed border-gray-300 bg-gray-50 p-8 hover:bg-gray-100 transition-colors cursor-pointer group">
                <div className="text-center">
                  {isUploading ? (
                    <div className="flex flex-col items-center">
                      <Loader2 className="h-10 w-10 text-blue-600 animate-spin mb-2" />
                      <p className="text-sm text-gray-500 font-medium">Leyendo con Gemini 2.0...</p>
                    </div>
                  ) : (
                    <>
                      <Upload className="mx-auto h-10 w-10 text-gray-400 group-hover:text-blue-500 transition-colors" />
                      <div className="mt-4 flex text-sm leading-6 text-gray-600 justify-center">
                        <label htmlFor="file-upload" className="relative cursor-pointer font-semibold text-blue-600 focus-within:outline-none hover:text-blue-500">
                          <span>Sube una imagen</span>
                          <Input id="file-upload" name="file-upload" type="file" className="sr-only" onChange={handleFileChange} disabled={isUploading} accept="image/*" />
                        </label>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">PNG, JPG hasta 10MB</p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* VISTA 2: RESULTADOS (Se muestra si SÍ tenemos datos) */}
      {invoiceData && (
        <Card className="w-full max-w-lg shadow-2xl border-blue-100 overflow-hidden animate-in fade-in zoom-in duration-300">
          <div className="bg-blue-600 p-4 text-white flex justify-between items-center">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-300" />
              <span className="font-bold text-lg">Análisis Finalizado</span>
            </div>
            <Badge variant="secondary" className="bg-blue-500 text-white hover:bg-blue-400 border-none">
              {invoiceData.confidence || "Alta fiabilidad"}
            </Badge>
          </div>
          
          <CardHeader className="pb-2">
            <div className="flex justify-between items-start">
              <div>
                <CardDescription className="text-xs uppercase tracking-wider font-bold text-gray-400">Proveedor</CardDescription>
                <CardTitle className="text-2xl font-bold text-gray-800">{invoiceData.providerName}</CardTitle>
              </div>
              <div className="text-right">
                <CardDescription className="text-xs uppercase tracking-wider font-bold text-gray-400">Total</CardDescription>
                <div className="text-3xl font-black text-blue-600">
                  {invoiceData.totalAmount?.toFixed(2)} {invoiceData.currency}
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Tabla de Ítems */}
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead>Concepto</TableHead>
                    <TableHead className="text-right">Cant.</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoiceData.items?.map((item: any, index: number) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium text-gray-700">{item.description}</TableCell>
                      <TableCell className="text-right text-gray-500">{item.quantity}</TableCell>
                      <TableCell className="text-right font-bold">{item.totalPrice?.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Aviso de IA */}
            {invoiceData.advice && (
              <div className="bg-yellow-50 border-l-4 border-yellow-400 p-3 rounded-r-md flex gap-3 items-start">
                <AlertTriangle className="h-5 w-5 text-yellow-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-yellow-800">Observación IA</p>
                  <p className="text-sm text-yellow-700">{invoiceData.advice}</p>
                </div>
              </div>
            )}
          </CardContent>

          <CardFooter className="bg-gray-50 p-4 border-t">
            <Button onClick={handleReset} variant="outline" className="w-full gap-2 hover:bg-white hover:text-blue-600">
              <RefreshCcw className="h-4 w-4" />
              Analizar otra factura
            </Button>
          </CardFooter>
        </Card>
      )}
    </main>
  )
}