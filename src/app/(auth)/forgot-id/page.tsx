"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import { toast } from "@/lib/ui/app-toast"
import { AuthShell } from "@/components/shared/AuthShell"
import { COUNTRY_CODES } from "@/constants/countryCodes"
import { isValidEmail } from "@/lib/validators"

export default function ForgotIdPage() {
  const router = useRouter()
  const [method, setMethod] = useState<"mobile" | "email">("mobile")

  // Mobile method state
  const [dialCode, setDialCode] = useState("+855")
  const [mobile, setMobile] = useState("")
  const [otpSent, setOtpSent] = useState(false)
  const [otpLoading, setOtpLoading] = useState(false)
  const [otpSeconds, setOtpSeconds] = useState(0)
  const [otp, setOtp] = useState("")
  const [otpVerified, setOtpVerified] = useState(false)

  // Email method state
  const [emailLocal, setEmailLocal] = useState("")
  const [emailDomain, setEmailDomain] = useState("")

  const [finding, setFinding] = useState(false)

  // Find results — masked ID(s) found; null = still on the form
  const [foundIds, setFoundIds] = useState<string[] | null>(null)

  // Demo ID returned by the lookup (mock); real build looks it up from the verified phone/email
  const DEMO_FOUND_ID = "testing@gmail.com"
  // Mask = expose the front, overlay the last 2 chars with ** (legacy FR-03)
  const maskId = (id: string) => (id.length <= 2 ? "**" : id.slice(0, -2) + "**")

  // OTP resend countdown — tick down to 0 once a code is sent
  useEffect(() => {
    if (otpSeconds <= 0) return
    const id = setTimeout(() => setOtpSeconds(otpSeconds - 1), 1000)
    return () => clearTimeout(id)
  }, [otpSeconds])

  const otpCountdown = `${Math.floor(otpSeconds / 60)}:${String(otpSeconds % 60).padStart(2, "0")}`

  function handleSendOtp() {
    if (!mobile) {
      toast.error("Please enter your mobile number")
      return
    }
    setOtpLoading(true)
    setTimeout(() => {
      setOtpLoading(false)
      setOtpSent(true)
      setOtpSeconds(180) // 3-minute resend countdown
      toast.success("OTP sent to " + dialCode + " " + mobile)
    }, 800)
  }

  function handleVerify() {
    if (!otp) {
      toast.error("Please enter the OTP")
      return
    }
    setOtpVerified(true)
    setOtpSeconds(0) // stop the resend countdown once verified
    toast.success("OTP verified")
  }

  function handleFind() {
    if (method === "mobile" && !otpVerified) {
      toast.error("Please verify the OTP first")
      return
    }
    if (method === "email") {
      if (!emailLocal || !emailDomain) {
        toast.error("Please enter your email")
        return
      }
      if (!isValidEmail(`${emailLocal}@${emailDomain}`)) {
        toast.error("Please enter a valid email address")
        return
      }
    }
    setFinding(true)
    setTimeout(() => {
      setFinding(false)
      setFoundIds([maskId(DEMO_FOUND_ID)])
    }, 800)
  }

  // ---- Find Results view ----
  if (foundIds) {
    return (
      <AuthShell title="Find Results">
        <p className="text-center font-semibold text-gray-800">
          {foundIds.length} ID(s) found with the information.
        </p>
        <div className="mt-4 min-h-[180px] rounded-md border bg-gray-50 p-4 text-gray-800">
          <ul className="space-y-1">
            {foundIds.map((id) => (
              <li key={id}>{id}</li>
            ))}
          </ul>
        </div>
        <Button
          type="button"
          className="mt-6 w-full bg-[#0069B9] hover:bg-[#0057A0] !text-white"
          onClick={() => router.push("/login")}
        >
          Confirmed
        </Button>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Forgot ID">
      <p className="mb-6 text-center font-semibold text-gray-800">Please choose a way to find your ID.</p>

      <Tabs value={method} onValueChange={(v) => setMethod(v as "mobile" | "email")}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="mobile">Mobile No.</TabsTrigger>
          <TabsTrigger value="email">Email</TabsTrigger>
        </TabsList>

        <TabsContent value="mobile" className="mt-4 space-y-3">
          <div className="space-y-1.5">
            <Label>Mobile No.</Label>
            <div className="flex items-center gap-2">
              <Select value={dialCode} onValueChange={setDialCode} disabled={otpSeconds > 0 || otpVerified}>
                <SelectTrigger className="h-[30px] w-[84px] shrink-0">
                  <span className="text-sm text-gray-700">{dialCode}</span>
                </SelectTrigger>
                <SelectContent>
                  {COUNTRY_CODES.map((c) => (
                    <SelectItem key={c.country} value={c.value}>
                      {c.value} · {c.country}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                className="h-[30px]"
                type="tel"
                placeholder="Enter Mobile No."
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                disabled={otpSeconds > 0 || otpVerified}
              />
              <Button
                type="button"
                className="h-[30px] shrink-0 bg-[#0069B9] hover:bg-[#0057A0] !text-white"
                onClick={handleSendOtp}
                disabled={otpLoading || otpSeconds > 0 || otpVerified}
              >
                {otpSeconds > 0 ? otpCountdown : otpLoading ? "Sending…" : otpSent ? "Resend OTP" : "Send OTP"}
              </Button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>OTP Number</Label>
            <div className="flex items-center gap-2">
              <Input
                placeholder="Enter authentication code"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                disabled={!otpSent}
              />
              <Button
                type="button"
                variant="outline"
                className="shrink-0"
                onClick={handleVerify}
                disabled={!otpSent || otpVerified}
              >
                {otpVerified ? "Verified" : "Verify"}
              </Button>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="email" className="mt-4 space-y-1.5">
          <Label>Email</Label>
          <div className="flex items-center gap-2">
            <Input type="email" placeholder="Email" value={emailLocal} onChange={(e) => setEmailLocal(e.target.value)} />
            <span className="text-gray-500">@</span>
            <Input placeholder="domain.com" value={emailDomain} onChange={(e) => setEmailDomain(e.target.value)} />
          </div>
        </TabsContent>
      </Tabs>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <Button type="button" variant="outline" onClick={() => router.push("/login")} disabled={finding}>
          Cancel
        </Button>
        <Button
          type="button"
          className="bg-[#0069B9] hover:bg-[#0057A0] !text-white"
          onClick={handleFind}
          disabled={finding}
        >
          {finding ? "Finding…" : "Find"}
        </Button>
      </div>
    </AuthShell>
  )
}
