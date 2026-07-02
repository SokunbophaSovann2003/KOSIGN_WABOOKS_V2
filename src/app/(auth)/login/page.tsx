"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Eye, EyeOff } from "lucide-react"
import { toast } from "@/lib/ui/app-toast"
import { useAuthStore } from "@/stores/authStore"
import { AuthShell } from "@/components/shared/AuthShell"
import { DEMO_LOGINS, type DemoLogin } from "@/constants/demoLogins"
import { isValidEmail } from "@/lib/validators"

export default function LoginPage() {
  const router = useRouter()
  const { setUser, setToken } = useAuthStore()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [saveId, setSaveId] = useState(true)
  const [isLoading, setIsLoading] = useState(false)

  function signIn(demo: DemoLogin) {
    setUser({
      id: demo.id,
      name: demo.name,
      email: demo.email,
      role: demo.role,
      companyId: "c-001",
      companyName: "WeBOOKS Co., Ltd.",
    })
    setToken("mock-token-" + Date.now())
    toast.success(`Signed in as ${demo.label}`)
    router.push("/")
  }

  function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    if (!email || !password) {
      toast.error("Please enter your User ID and password")
      return
    }
    if (!isValidEmail(email)) {
      toast.error("User ID must be a valid email address")
      return
    }
    setIsLoading(true)
    setTimeout(() => {
      setIsLoading(false)
      // Mock credential check — replace with real API call when backend is ready
      const match = DEMO_LOGINS.find((d) => d.email === email && d.password === password)
      if (!match) {
        toast.error("Invalid User ID or password")
        return
      }
      if (!match.available) {
        toast.error(`The ${match.label} role is not available yet`)
        return
      }
      signIn(match)
    }, 800)
  }

  function quickLogin(demo: DemoLogin) {
    setEmail(demo.email)
    setPassword(demo.password)
    setIsLoading(true)
    setTimeout(() => {
      setIsLoading(false)
      signIn(demo)
    }, 500)
  }

  return (
    <AuthShell>
      <form onSubmit={handleLogin} className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="userId">User ID</Label>
          <Input
            id="userId"
            type="email"
            placeholder="admin@kosign.com.kh"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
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

        <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
          <Checkbox checked={saveId} onCheckedChange={(v) => setSaveId(v === true)} />
          Save ID
        </label>

        <Button
          type="submit"
          className="w-full bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
          disabled={isLoading}
        >
          {isLoading ? "Signing in…" : "Login"}
        </Button>
      </form>

      {/* Demo quick-login — one per role (prototype only) */}
      <div className="mt-6">
        <p className="mb-2 text-center text-xs font-medium uppercase tracking-wide text-gray-400">
          Demo quick login
        </p>
        <div className="grid grid-cols-3 gap-2">
          {DEMO_LOGINS.map((d) => (
            <Button
              key={d.role}
              type="button"
              variant="outline"
              className="text-xs"
              disabled={isLoading || !d.available}
              title={d.available ? undefined : "Not available yet"}
              onClick={() => quickLogin(d)}
            >
              {d.label}
            </Button>
          ))}
        </div>
        <p className="mt-2 text-center text-xs text-gray-400">
          All demo accounts use password <span className="font-mono">password123</span>
        </p>
      </div>

      <ul className="mt-6 space-y-2 text-sm text-gray-500">
        <li className="flex items-center gap-2">
          <span className="text-gray-400">•</span>
          <Link href="/signup" className="hover:text-[#0069B9] hover:underline">
            Sign Up
          </Link>
        </li>
        <li className="flex items-center gap-2">
          <span className="text-gray-400">•</span>
          <Link href="/forgot-id" className="hover:text-[#0069B9] hover:underline">
            Forgot ID
          </Link>
        </li>
        <li className="flex items-center gap-2">
          <span className="text-gray-400">•</span>
          <Link href="/forgot-password" className="hover:text-[#0069B9] hover:underline">
            Forgot Password
          </Link>
        </li>
      </ul>
    </AuthShell>
  )
}
