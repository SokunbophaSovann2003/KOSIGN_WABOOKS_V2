"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { BookOpen, Eye, EyeOff } from "lucide-react"
import { toast } from "sonner"
import { useAuthStore } from "@/stores/authStore"

const DEMO_EMAIL = "admin@kosign.com.kh"
const DEMO_PASSWORD = "password123"

export default function LoginPage() {
  const router = useRouter()
  const { setUser, setToken } = useAuthStore()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    if (!email || !password) {
      toast.error("Please enter your email and password")
      return
    }
    setIsLoading(true)
    setTimeout(() => {
      setIsLoading(false)
      // Mock credential check — replace with real API call when backend is ready
      if (email !== DEMO_EMAIL || password !== DEMO_PASSWORD) {
        toast.error("Invalid email or password")
        return
      }
      setUser({ id: "u-001", name: "Admin", email, role: "admin", companyId: "c-001", companyName: "WABOOKS Co., Ltd." })
      setToken("mock-token-" + Date.now())
      toast.success("Login successful")
      router.push("/")
    }, 800)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#0069B9] text-white">
              <BookOpen className="h-7 w-7" />
            </div>
          </div>
          <CardTitle className="text-2xl">WABOOKS</CardTitle>
          <CardDescription>Sign in to your accounting dashboard</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@kosign.com.kh"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <Button
              type="submit"
              className="w-full bg-[#0069B9] hover:bg-[#0057A0]"
              disabled={isLoading}
            >
              {isLoading ? "Signing in..." : "Sign In"}
            </Button>
          </form>
          <p className="mt-4 text-center text-xs text-gray-400">
            Demo — use <span className="font-mono">{DEMO_EMAIL}</span> / <span className="font-mono">password123</span>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
