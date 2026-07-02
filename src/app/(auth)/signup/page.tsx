"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import { X, HelpCircle, Eye, EyeOff } from "lucide-react"
import { toast } from "@/lib/ui/app-toast"
import { AuthShell } from "@/components/shared/AuthShell"
import { COUNTRY_CODES } from "@/constants/countryCodes"
import { COUNTRIES } from "@/constants/countries"
import { isIdTaken } from "@/constants/demoLogins"
import { isValidEmail } from "@/lib/validators"

const PRIMARY = "#0069B9"
const PRIMARY_HOVER = "#0057A0"

type Step = 0 | 1 | 2 | 3

function Required() {
  return <span className="ml-0.5 text-red-500">•</span>
}

export default function SignupPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>(0)

  // Step 0 — Tax ID check
  const [taxId, setTaxId] = useState("")

  // Step 1 — Business information
  const [businessName, setBusinessName] = useState("")
  const [representative, setRepresentative] = useState("")
  const [address1, setAddress1] = useState("")
  const [cityState, setCityState] = useState("")
  const [country, setCountry] = useState("Cambodia")

  // Step 2 — User profile
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [dialCode, setDialCode] = useState("+855")
  const [phone, setPhone] = useState("")
  const [otpSent, setOtpSent] = useState(false)
  const [otpLoading, setOtpLoading] = useState(false)
  const [otpSeconds, setOtpSeconds] = useState(0)
  const [otp, setOtp] = useState("")
  const [otpVerified, setOtpVerified] = useState(false)
  const [loginId, setLoginId] = useState("")
  const [idChecked, setIdChecked] = useState(false)
  const [password, setPassword] = useState("")
  const [showPw, setShowPw] = useState(false)
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showConfirmPw, setShowConfirmPw] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [creating, setCreating] = useState(false)

  // Step 2 (existing-account variant) — authenticate with an existing WeBOOKS login
  const [profileMode, setProfileMode] = useState<"new" | "existing">("new")
  const [existingId, setExistingId] = useState("")
  const [existingPw, setExistingPw] = useState("")
  const [showExistingPw, setShowExistingPw] = useState(false)

  // OTP resend countdown — tick down to 0 once a code is sent
  useEffect(() => {
    if (otpSeconds <= 0) return
    const id = setTimeout(() => setOtpSeconds(otpSeconds - 1), 1000)
    return () => clearTimeout(id)
  }, [otpSeconds])

  const otpCountdown = `${Math.floor(otpSeconds / 60)}:${String(otpSeconds % 60).padStart(2, "0")}`

  function passwordStrength(pw: string): { label: string; color: string } {
    if (pw.length === 0) return { label: "", color: "" }
    let score = 0
    if (pw.length >= 8) score++
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++
    if (/\d/.test(pw)) score++
    if (/[^A-Za-z0-9]/.test(pw)) score++
    if (score <= 1) return { label: "Weak", color: "text-red-500" }
    if (score <= 3) return { label: "Medium", color: "text-amber-500" }
    return { label: "Strong", color: "text-[#0069B9]" }
  }

  // ---- Step handlers ----
  function handleConfirmTaxId() {
    if (!taxId.trim()) {
      toast.error("Please enter your company's Tax ID")
      return
    }
    // Demo: pretend the company is not yet registered → proceed to sign up
    toast.success("Company not registered yet — let's set it up")
    setStep(1)
  }

  function handleBusinessNext() {
    if (!businessName.trim() || !representative.trim() || !address1.trim()) {
      toast.error("Please fill in all required business fields")
      return
    }
    setStep(2)
  }

  function handleSendOtp() {
    if (!phone.trim()) {
      toast.error("Please enter your mobile number")
      return
    }
    setOtpLoading(true)
    setTimeout(() => {
      setOtpLoading(false)
      setOtpSent(true)
      setOtpSeconds(180) // 3-minute resend countdown
      toast.success("OTP sent to " + dialCode + " " + phone)
    }, 800)
  }

  function handleVerifyOtp() {
    if (!otp.trim()) {
      toast.error("Please enter the OTP")
      return
    }
    setOtpVerified(true)
    setOtpSeconds(0) // stop the resend countdown once verified
    toast.success("Phone number verified")
  }

  function handleCheckId() {
    if (!loginId.trim()) {
      toast.error("Please enter an ID (E-Mail)")
      return
    }
    if (!isValidEmail(loginId)) {
      toast.error("ID must be a valid email address")
      return
    }
    if (isIdTaken(loginId)) {
      toast.error("This ID is already in use — please choose another")
      return
    }
    setIdChecked(true)
    toast.success("This ID is available")
  }

  function handleExistingNext() {
    if (!existingId.trim() || !existingPw.trim()) {
      toast.error("Please enter your existing ID and password")
      return
    }
    if (!isValidEmail(existingId)) {
      toast.error("ID must be a valid email address")
      return
    }
    if (!agreed) {
      toast.error("Please agree to the Terms and Conditions")
      return
    }
    setCreating(true)
    setTimeout(() => {
      setCreating(false)
      setStep(3)
    }, 800)
  }

  function handleProfileNext() {
    if (!name.trim() || !email.trim() || !phone.trim()) {
      toast.error("Please complete the required fields")
      return
    }
    if (!isValidEmail(email)) {
      toast.error("Please enter a valid e-mail address")
      return
    }
    if (!otpVerified) {
      toast.error("Please verify your phone number")
      return
    }
    if (!idChecked) {
      toast.error("Please confirm your ID (E-Mail) availability")
      return
    }
    if (!password || password !== confirmPassword) {
      toast.error("Passwords do not match")
      return
    }
    if (!agreed) {
      toast.error("Please agree to the Terms and Conditions")
      return
    }
    setCreating(true)
    setTimeout(() => {
      setCreating(false)
      setStep(3)
    }, 800)
  }

  const stepTitle =
    step === 0 ? "Sign Up" : step === 1 ? "Check Business Information" : step === 2 ? "User Profile" : "Complete"

  const strength = passwordStrength(password)

  return (
    <AuthShell title={stepTitle} progress={(step + 1) / 4}>
      <div>
        {/* STEP 0 — Tax ID check */}
          {step === 0 && (
            <div className="space-y-6 text-center">
              <p className="text-lg font-bold text-[#0069B9]">🎉 Welcome 🎉</p>
              <p className="font-semibold text-gray-800">Thank you very much for your interest in WeBOOKS</p>
              <p className="text-gray-700">
                Please enter your company&apos;s Tax ID to check whether your company has been registered already.
              </p>
              <div className="flex items-center gap-3 rounded-md border px-3">
                <span className="shrink-0 whitespace-nowrap text-sm text-gray-500">Tax ID</span>
                <Input
                  className="border-0 text-center shadow-none focus-visible:ring-0"
                  placeholder="K005-000000000"
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                />
                {taxId && (
                  <button
                    type="button"
                    onClick={() => setTaxId("")}
                    className="shrink-0 text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Button type="button" variant="outline" onClick={() => router.push("/login")}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  className="bg-[#0069B9] hover:bg-[#0057A0] !text-white"
                  onClick={handleConfirmTaxId}
                >
                  Confirm
                </Button>
              </div>
            </div>
          )}

          {/* STEP 1 — Business information */}
          {step === 1 && (
            <div className="space-y-4">
              <p className="text-center font-semibold text-gray-800">Please enter your Tax ID to sign up.</p>

              <div className="space-y-1.5">
                <Label>
                  VAT TIN <Required />
                </Label>
                <Input value={taxId} readOnly disabled className="bg-gray-50" />
              </div>

              <div className="space-y-1.5">
                <Label>
                  Business Name <Required />
                </Label>
                <Input placeholder="Business Name" value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
              </div>

              <div className="space-y-1.5">
                <Label>
                  Representative <Required />
                </Label>
                <Input placeholder="Representative" value={representative} onChange={(e) => setRepresentative(e.target.value)} />
              </div>

              <div className="space-y-1.5">
                <Label>
                  Address <Required />
                </Label>
                <Input placeholder="Address 1" value={address1} onChange={(e) => setAddress1(e.target.value)} />
                <Input placeholder="City/State" value={cityState} onChange={(e) => setCityState(e.target.value)} />
                <Select value={country} onValueChange={setCountry}>
                  <SelectTrigger>
                    <SelectValue placeholder="Country" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    {COUNTRIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <Button type="button" variant="outline" onClick={() => setStep(0)}>
                  Back
                </Button>
                <Button type="button" className="bg-[#0069B9] hover:bg-[#0057A0] !text-white" onClick={handleBusinessNext}>
                  Next
                </Button>
              </div>
            </div>
          )}

          {/* STEP 2 — User profile (new account) */}
          {step === 2 && profileMode === "new" && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label>
                  Name <Required />
                </Label>
                <Input placeholder="Enter your real name" value={name} onChange={(e) => setName(e.target.value)} />
              </div>

              <div className="space-y-1.5">
                <Label>
                  E-mail <Required />
                </Label>
                <Input type="email" placeholder="Enter E-Mail" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>

              <div className="space-y-1.5">
                <Label>
                  Phone <Required />
                </Label>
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
                    placeholder="Enter your mobile no."
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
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
                <Label>
                  OTP Number <Required />
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="Enter authentication code"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    disabled={!otpSent}
                  />
                  <Button type="button" variant="outline" className="shrink-0" onClick={handleVerifyOtp} disabled={!otpSent || otpVerified}>
                    {otpVerified ? "Verified" : "Verify"}
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>
                  ID (E-mail) <Required />
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="email"
                    placeholder="Enter ID (E-Mail)"
                    value={loginId}
                    onChange={(e) => {
                      setLoginId(e.target.value)
                      setIdChecked(false)
                    }}
                  />
                  <Button type="button" className="shrink-0 bg-[#0069B9] hover:bg-[#0057A0] !text-white" onClick={handleCheckId}>
                    Confirm
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="flex items-center gap-1">
                  Password <HelpCircle className="h-3.5 w-3.5 text-gray-400" />
                </Label>
                <div className="relative">
                  <Input
                    type={showPw ? "text" : "password"}
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    onClick={() => setShowPw(!showPw)}
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {strength.label && <p className={`text-xs font-semibold ${strength.color}`}>{strength.label}</p>}
              </div>

              <div className="space-y-1.5">
                <Label>Confirm Password</Label>
                <div className="relative">
                  <Input
                    type={showConfirmPw ? "text" : "password"}
                    placeholder="Enter confirm password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    onClick={() => setShowConfirmPw(!showConfirmPw)}
                  >
                    {showConfirmPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="border-t pt-4">
                <label className="flex items-center gap-2 font-semibold text-gray-800">
                  <Checkbox checked={agreed} onCheckedChange={(v) => setAgreed(v === true)} />
                  Terms and Conditions
                </label>
                <ol className="mt-2 space-y-1 text-sm text-gray-600">
                  <li>1. Agree WeBOOKS Terms and Conditions</li>
                  <li>2. Agree the Collection and Use of Personal Information</li>
                  <li>3. Agree the Handling and Entrustment of Personal Information</li>
                </ol>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <Button type="button" variant="outline" onClick={() => setStep(1)} disabled={creating}>
                  Back
                </Button>
                <Button
                  type="button"
                  className="bg-[#0069B9] hover:bg-[#0057A0] !text-white"
                  onClick={handleProfileNext}
                  disabled={creating}
                >
                  {creating ? "Creating…" : "Create"}
                </Button>
              </div>

              <p className="text-center text-sm text-gray-600">
                Do you already have an account?{" "}
                <button
                  type="button"
                  onClick={() => setProfileMode("existing")}
                  className="font-medium text-[#0069B9] underline"
                >
                  Sign-up with existing account
                </button>
              </p>
            </div>
          )}

          {/* STEP 2 — User profile (existing account) */}
          {step === 2 && profileMode === "existing" && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label>
                  ID <Required />
                </Label>
                <Input
                  type="email"
                  placeholder="Please enter your existing ID (E-mail)"
                  value={existingId}
                  onChange={(e) => setExistingId(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>
                  Password <Required />
                </Label>
                <div className="relative">
                  <Input
                    type={showExistingPw ? "text" : "password"}
                    placeholder="Please enter your password"
                    value={existingPw}
                    onChange={(e) => setExistingPw(e.target.value)}
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    onClick={() => setShowExistingPw(!showExistingPw)}
                  >
                    {showExistingPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="border-t pt-4">
                <label className="flex items-center gap-2 font-semibold text-gray-800">
                  <Checkbox checked={agreed} onCheckedChange={(v) => setAgreed(v === true)} />
                  Terms and Conditions
                </label>
                <ol className="mt-2 space-y-1 text-sm text-gray-600">
                  <li>1. Agree WeBOOKS Terms and Conditions</li>
                  <li>2. Agree the Collection and Use of Personal Information</li>
                  <li>3. Agree the Handling and Entrustment of Personal Information</li>
                </ol>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <Button type="button" variant="outline" onClick={() => setProfileMode("new")} disabled={creating}>
                  Back
                </Button>
                <Button
                  type="button"
                  className="bg-[#0069B9] hover:bg-[#0057A0] !text-white"
                  onClick={handleExistingNext}
                  disabled={creating}
                >
                  {creating ? "Creating…" : "Create"}
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3 — Complete */}
          {step === 3 && (
            <div className="space-y-8 py-6 text-center">
              <div className="space-y-1 text-gray-700">
                <p>Thank you for the Sign Up.</p>
                <p>WeBOOKS membership has been signed up.</p>
              </div>
              <Button
                type="button"
                className="w-full bg-[#0069B9] hover:bg-[#0057A0] !text-white"
                onClick={() => router.push("/login")}
              >
                Go to Login Page
              </Button>
            </div>
          )}
      </div>
    </AuthShell>
  )
}
