'use server'

import { supabaseAdmin } from "@/src/lib/supabase"
import { PrismaClient } from "@prisma/client"
import { revalidatePath } from "next/cache"
import { GoogleGenerativeAI } from "@google/generative-ai"

const prisma = new PrismaClient()
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY!)

export async function uploadInvoice(formData: FormData) {
  const file = formData.get('file') as File
  if (!file) return { success: false, error: "No hay archivo" }

  try {
    // 1. Convertir imagen
    const arrayBuffer = await file.arrayBuffer()
    const base64Image = Buffer.from(arrayBuffer).toString('base64')

    // 2. Subir a Supabase
    const fileName = `${Date.now()}-${file.name}`
    const { data: uploadData, error: uploadError } = await supabaseAdmin
      .storage.from('invoices').upload(fileName, Buffer.from(arrayBuffer), { contentType: file.type, upsert: false })

    if (uploadError) throw new Error("Error subiendo a Supabase")

    // 3. Llamar a Google (USANDO EL ALIAS GENÉRICO QUE SALÍA EN TU LISTA)
    console.log("🤖 Consultando a Gemini Flash Latest...")
    
    // CAMBIO AQUÍ: Usamos 'gemini-flash-latest' que es el comodín gratuito
    const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" })

    const prompt = `Analiza esta factura. Devuelve UNICAMENTE un JSON (sin markdown, sin la palabra json) con esta estructura:
    {
      "providerName": "Empresa",
      "totalAmount": 0.0,
      "currency": "EUR",
      "items": [{"description": "item", "totalPrice": 0.0}]
    }`

    const result = await model.generateContent([
      prompt,
      { inlineData: { data: base64Image, mimeType: file.type } }
    ])
    
    const responseText = result.response.text()
    console.log("✅ Raw Response:", responseText)

    // Limpieza de respuesta
    const cleanedText = responseText.replace(/```json/g, '').replace(/```/g, '').trim()
    const extractedData = JSON.parse(cleanedText)

    // 4. Guardar en BD
    let user = await prisma.user.findFirst()
    if (!user) user = await prisma.user.create({ data: { email: "demo@test.com", name: "Demo" } })

    await prisma.invoice.create({
      data: {
        userId: user.id,
        fileUrl: uploadData.path,
        status: "COMPLETED",
        providerName: extractedData.providerName || "Desconocido",
        totalAmount: extractedData.totalAmount || 0,
        currency: extractedData.currency || "EUR",
        extractedData: extractedData as any, 
        items: {
          create: extractedData.items?.map((item: any) => ({
             description: item.description || "Item",
             quantity: 1,
             unitPrice: item.totalPrice || 0,
             totalPrice: item.totalPrice || 0
          }))
        }
      }
    })

    revalidatePath('/')
    return { 
    success: true, 
    message: "Análisis completado",
    data: extractedData
}

  } catch (error: any) {
    console.error("❌ ERROR:", error)
    return { success: false, error: error.message }
  }
}