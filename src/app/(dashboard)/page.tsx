"use client"

import { PageHeader } from "@/components/layout/PageHeader"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, FileText, Receipt, DollarSign, TrendingUp, TrendingDown } from "lucide-react"
import Link from "next/link"
import { ROUTES } from "@/constants/routes"

const quickLinks = [
  { label: "Contacts", href: ROUTES.CONTACTS, icon: Users, count: 120, color: "bg-blue-500" },
  { label: "Invoices", href: ROUTES.INVOICE, icon: FileText, count: 79, color: "bg-green-500" },
  { label: "Bills", href: ROUTES.BILL, icon: Receipt, count: 45, color: "bg-orange-500" },
  { label: "Cash Book", href: ROUTES.CASH_BOOK, icon: DollarSign, count: 156, color: "bg-purple-500" },
]

export default function DashboardPage() {
  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Welcome to WABOOKS - Your accounting overview"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {quickLinks.map((link) => (
          <Link key={link.href} href={link.href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-500">{link.label}</p>
                    <p className="text-2xl font-bold text-gray-800 mt-1">{link.count}</p>
                  </div>
                  <div className={`${link.color} p-3 rounded-lg`}>
                    <link.icon className="h-5 w-5 text-white" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-500" />
              Recent Invoices
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-500">No recent invoices to display.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-red-500" />
              Recent Bills
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-500">No recent bills to display.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
