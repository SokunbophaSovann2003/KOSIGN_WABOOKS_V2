import type { Metadata } from "next"
import { Inter, Noto_Sans_Khmer, Noto_Sans_KR } from "next/font/google"
import "./globals.css"
import { cn } from "@/lib/utils"
import { QueryProvider } from "@/providers/query-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Toaster } from "@/components/ui/sonner"
import { AlertModal } from "@/components/shared/AlertModal"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
})

const notoSansKhmer = Noto_Sans_Khmer({
  subsets: ["khmer"],
  variable: "--font-khmer",
  weight: ["400", "500", "600", "700"],
})

const notoSansKR = Noto_Sans_KR({
  subsets: ["latin"],
  variable: "--font-korean",
  weight: ["400", "500", "600", "700"],
})

export const metadata: Metadata = {
  title: "WeBOOKS - Accounting & Bookkeeping",
  description: "Smart accounting & bookkeeping SaaS for Cambodian businesses",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={cn(inter.variable, notoSansKhmer.variable, notoSansKR.variable)}>
      <body className="antialiased font-sans">
        <QueryProvider>
          <TooltipProvider>
            {children}
          </TooltipProvider>
        </QueryProvider>
        <Toaster position="top-right" richColors />
        <AlertModal />
        <ConfirmDialog />
      </body>
    </html>
  )
}
