"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Shield, Lock, Eye, EyeOff } from "lucide-react"

interface LoginScreenProps {
  onLogin: (email: string, password: string) => void
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 p-4">
        <div className="w-full max-w-md">
          <div className="bg-white/60 dark:bg-black/20 backdrop-blur-2xl border border-white/20 dark:border-white/10 shadow-2xl rounded-3xl p-8">
            <div className="text-center">
              <div className="p-4 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg shadow-blue-500/25 mx-auto w-fit">
                <Shield className="h-10 w-10 text-white" />
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mt-4">
                Loading...
              </h1>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onLogin(email, password)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 p-4 relative overflow-hidden">
      {/* Subtle background elements - Apple style */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-400/10 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-400/10 rounded-full blur-3xl"></div>
        <div className="absolute top-1/3 left-1/4 w-60 h-60 bg-pink-400/5 rounded-full blur-2xl"></div>
      </div>

      {/* Main login card with refined glassmorphism */}
      <div className="w-full max-w-md relative z-10">
        <Card className="bg-white/60 dark:bg-black/20 backdrop-blur-2xl border border-white/20 dark:border-white/10 shadow-2xl rounded-3xl">
          <CardHeader className="text-center pb-6 space-y-4">
            {/* Logo with subtle 3D effect */}
            <div className="flex justify-center">
              <div className="p-4 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30 transition-all duration-300 hover:-translate-y-0.5">
                <Shield className="h-10 w-10 text-white" />
              </div>
            </div>
            
            {/* Title */}
            <div className="space-y-2">
              <CardTitle className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Federated Fraud Detection
              </CardTitle>
              <CardDescription className="text-base text-muted-foreground">
                Enterprise-grade collaborative security platform
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email field with glassmorphic input */}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium text-foreground">
                  Email Address
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@platform.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 bg-white/50 dark:bg-black/30 backdrop-blur-sm border border-white/30 dark:border-white/20 focus:bg-white/70 dark:focus:bg-black/40 transition-all duration-300 focus:shadow-lg focus:shadow-blue-500/10"
                  required
                />
              </div>

              {/* Password field */}
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium text-foreground">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 bg-white/50 dark:bg-black/30 backdrop-blur-sm border border-white/30 dark:border-white/20 pr-10 focus:bg-white/70 dark:focus:bg-black/40 transition-all duration-300 focus:shadow-lg focus:shadow-blue-500/10"
                    required
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 hover:bg-white/20 dark:hover:bg-white/10 transition-colors"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Eye className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                </div>
              </div>

              {/* Submit button with premium styling */}
              <Button 
                type="submit" 
                className="w-full h-11 text-base font-medium bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30 transition-all duration-300 hover:-translate-y-0.5"
              >
                <Lock className="h-4 w-4 mr-2" />
                Sign In Securely
              </Button>
            </form>

            {/* Demo credentials with glassmorphic cards */}
            <div className="border-t border-white/20 dark:border-white/10 pt-6">
              <div className="text-center text-sm text-muted-foreground space-y-3">
                <p className="font-medium">Demo Credentials:</p>
                <div className="grid grid-cols-1 gap-2">
                  <div className="p-3 bg-white/40 dark:bg-black/20 backdrop-blur-sm border border-white/30 dark:border-white/20 rounded-xl hover:bg-white/50 dark:hover:bg-black/30 transition-all duration-300 hover:shadow-md">
                    <p className="font-medium text-blue-600 text-xs mb-1">Administrator</p>
                    <p className="text-xs text-muted-foreground">admin@platform.com / admin123</p>
                  </div>
                  <div className="p-3 bg-white/40 dark:bg-black/20 backdrop-blur-sm border border-white/30 dark:border-white/20 rounded-xl hover:bg-white/50 dark:hover:bg-black/30 transition-all duration-300 hover:shadow-md">
                    <p className="font-medium text-purple-600 text-xs mb-1">Bank Nodes</p>
                    <p className="text-xs text-muted-foreground">banka@bank.com / bank123</p>
                    <p className="text-xs text-muted-foreground">bankb@bank.com / bank123</p>
                    <p className="text-xs text-muted-foreground">bankc@bank.com / bank123</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Security badges with subtle styling */}
        <div className="mt-6 flex justify-center items-center gap-6 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full shadow-sm shadow-green-500/50"></div>
            <span>GDPR Compliant</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full shadow-sm shadow-green-500/50"></div>
            <span>DPDP Ready</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full shadow-sm shadow-green-500/50"></div>
            <span>HIPAA-Safe AI</span>
          </div>
        </div>
      </div>
    </div>
  )
}