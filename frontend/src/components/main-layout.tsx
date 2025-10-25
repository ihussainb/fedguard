'use client'

import { useState, useEffect } from "react"
import { SidebarHeader } from "@/components/ui/sidebar"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  LayoutDashboard,
  Activity,
  Upload,
  TrendingUp,
  FileText,
  Settings,
  LogOut,
  ChevronDown,
  Moon,
  Sun,
  Menu,
} from "lucide-react"
import { useTheme } from "next-themes"
import { AdminDashboard } from "@/components/admin-dashboard"
import { RealTimePredictions } from "@/components/real-time-predictions"
import { UploadTrain } from "@/components/upload-train"
import { ModelPerformance } from "@/components/model-performance"
import { LogsView } from "@/components/logs-view"
import { SettingsPage } from "@/components/settings-page"
import { NodeDashboard } from "@/components/node-dashboard"
import { DataUpload } from "@/components/data-upload"
import { RealTimeMonitoring } from "@/components/real-time-monitoring"
import { Shield } from "lucide-react"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { apiService } from '@/lib/api'

interface MainLayoutProps {
  user: { 
    role: "admin" | "bank"; 
    full_name: string; 
    username: string;
    bank_name?: string;
    name?: string;
    bankId?: string;
  }
  onLogout: () => void
}

export function MainLayout({ user, onLogout }: MainLayoutProps) {
  const [activeTab, setActiveTab] = useState("dashboard")
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { theme, setTheme } = useTheme()
  const [systemState, setSystemState] = useState(null);

  useEffect(() => {
    const fetchStatus = async () => {
      const status = await apiService.getSystemStatus();
      if (status && !status.error) {
        setSystemState(status);
      }
    };
    fetchStatus();
    const interval = setInterval(fetchStatus, 3000);
    return () => clearInterval(interval);
  }, []);

  const adminMenuItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "monitoring", label: "Real-Time Monitoring", icon: Activity },
    { id: "upload", label: "Data Management", icon: Upload },
    { id: "performance", label: "Model Performance", icon: TrendingUp },
    { id: "logs", label: "System Logs", icon: FileText },
    { id: "settings", label: "Settings", icon: Settings },
  ]

  const nodeMenuItems = [
    { id: "dashboard", label: "Node Dashboard", icon: LayoutDashboard },
    { id: "monitoring", label: "Node Monitoring", icon: Activity },
    { id: "upload", label: "Data Upload", icon: Upload },
    { id: "settings", label: "Node Settings", icon: Settings },
  ]

  const menuItems = user.role === "admin" ? adminMenuItems : nodeMenuItems

  const handleMenuItemClick = (tabId: string) => {
    setActiveTab(tabId)
    setMobileMenuOpen(false)
  }

  const renderContent = () => {
    if (!systemState) {
      // Show a loading state while waiting for the first API response
      return <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500 mb-3"></div>
          <p className="text-lg font-medium text-gray-700 dark:text-gray-300">Loading System Status...</p>
        </div>
      </div>;
    }

    if (user.role === "admin") {
      switch (activeTab) {
        case "dashboard":
          return <AdminDashboard userRole={user.role} systemState={systemState} />
        case "monitoring":
          return <RealTimeMonitoring userRole={user.role} />
        case "upload":
          return <UploadTrain bankId={user.username.replace('bank', '').replace('@bank.com', '')} />
        case "performance":
          return <ModelPerformance userRole={user.role} />
        case "logs":
          return <LogsView userRole={user.role} />
        case "settings":
          return <SettingsPage userRole={user.role} />
        default:
          return <AdminDashboard userRole={user.role} systemState={systemState} />
      }
    } else {
      // For bank users, determine bankId from username
      const bankId = user.username.replace('bank', '').replace('@bank.com', '');
      switch (activeTab) {
        case "dashboard":
          return <NodeDashboard bankId={bankId} systemState={systemState} />
        case "monitoring":
          return <RealTimeMonitoring userRole={user.role} />
        case "upload":
          return <UploadTrain bankId={bankId} />
        case "settings":
          return <SettingsPage userRole={user.role} />
        default:
          return <NodeDashboard bankId={bankId} systemState={systemState} />
      }
    }
  }


  const SidebarContent = () => (
    <>
      <SidebarHeader className="border-b bg-white/60 dark:bg-black/20 backdrop-blur-xl border-white/20 dark:border-white/10">
        <div className="flex items-center gap-3 px-4 py-4">
          <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30 transition-all duration-300 hover:-translate-y-0.5">
            <Shield className="h-7 w-7 text-white" />
          </div>
          <div>
            <div className="font-bold text-xl">Fraud Detection</div>
            <div className="text-xs opacity-90 font-medium">Enterprise Platform</div>
          </div>
        </div>
      </SidebarHeader>
      <div className="py-3 flex-1">
        <div className="space-y-2 px-2">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleMenuItemClick(item.id)}
              className={`w-full flex items-center gap-3 h-12 px-4 rounded-2xl transition-all duration-300 text-left ${
                activeTab === item.id
                  ? "bg-white/40 dark:bg-black/30 backdrop-blur-sm border border-white/30 dark:border-white/20 text-primary font-semibold shadow-lg shadow-blue-500/10"
                  : "hover:bg-white/30 dark:hover:bg-black/20 text-muted-foreground hover:text-foreground hover:shadow-md"
              }`}
            >
              <item.icon className={`h-5 w-5 ${
                activeTab === item.id ? "text-primary" : ""
              }`} />
              <span className="font-medium">{item.label}</span>
              {activeTab === item.id && (
                <div className="ml-auto w-2 h-2 bg-primary rounded-full shadow-sm shadow-primary/50"></div>
              )}
            </button>
          ))}
        </div>
      </div>
      <div className="border-t border-white/20 dark:border-white/10 p-3 mt-auto">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="w-full flex items-center gap-3 h-14 px-3 rounded-2xl hover:bg-white/30 dark:hover:bg-black/20 transition-all duration-300 hover:shadow-md">
              <Avatar className="h-9 w-9 shadow-md">
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-blue-600 text-white font-bold text-sm">
                  {user.full_name
                    ? user.full_name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                    : user.username
                    ? user.username.substring(0, 2).toUpperCase()
                    : "U"}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 text-left">
                <div className="font-semibold text-sm truncate">
                  {user.full_name || user.username}
                </div>
                <div className="text-xs text-muted-foreground">
                  {user.role === "admin" ? "Administrator" : user.bank_name || "Bank Node"}
                </div>
              </div>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" className="bg-white/80 dark:bg-black/40 backdrop-blur-xl border border-white/20 dark:border-white/10 min-w-[--radix-popper-anchor-width] shadow-xl">
            <DropdownMenuItem onClick={onLogout} className="rounded-lg hover:bg-white/50 dark:hover:bg-black/30">
              <LogOut className="h-4 w-4 mr-2" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  )

  return (
    <div className="flex h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      {/* Desktop Sidebar - Always visible on lg+ screens */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 lg:border-r lg:bg-white/40 dark:lg:bg-black/20 lg:backdrop-blur-xl lg:border-white/20 dark:lg:border-white/10 lg:fixed lg:inset-y-0 lg:z-50">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="sm" className="lg:hidden h-10 w-10 bg-white/30 dark:bg-black/20 backdrop-blur-sm hover:bg-white/40 dark:hover:bg-black/30 rounded-lg">
            <Menu className="h-5 w-5" />
            <span className="sr-only">Toggle menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-72 p-0 lg:hidden bg-white/60 dark:bg-black/20 backdrop-blur-xl border-0">
          <SheetHeader>
            <SheetTitle className="sr-only">Menu</SheetTitle>
          </SheetHeader>
          <div className="flex flex-col h-full">
            <SidebarContent />
          </div>
        </SheetContent>
      </Sheet>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:ml-72">
        {/* Header */}
        <header className="flex h-18 shrink-0 items-center justify-between bg-white/60 dark:bg-black/20 backdrop-blur-xl border-b border-white/20 dark:border-white/10 px-6 sm:px-8 lg:px-10">
          <div className="flex items-center gap-6">
            {/* Mobile Menu Button */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="sm" className="lg:hidden h-10 w-10 bg-white/30 dark:bg-black/20 backdrop-blur-sm hover:bg-white/40 dark:hover:bg-black/30 rounded-lg">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle menu</span>
                </Button>
              </SheetTrigger>
            </Sheet>

            <div className="h-8 w-px bg-border/50 hidden lg:block" />
            <div className="space-y-1">
              <h1 className="font-bold text-xl bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">{menuItems.find((item) => item.id === activeTab)?.label}</h1>
              <p className="text-sm text-muted-foreground font-medium">
                {user.role === "admin" ? "System Administrator" : user.bank_name || "Bank Node"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              className="h-10 w-10 bg-white/30 dark:bg-black/20 backdrop-blur-sm hover:bg-white/40 dark:hover:bg-black/30 rounded-lg hover:shadow-md transition-all duration-300"
            >
              <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
              <span className="sr-only">Toggle theme</span>
            </Button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-auto">
          <div className="h-full p-6 sm:p-8 lg:p-10">
            <div className="max-w-full mx-auto h-full">{renderContent()}</div>
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-white/20 dark:border-white/10 bg-white/40 dark:bg-black/20 backdrop-blur-xl px-6 sm:px-8 lg:px-10 py-4 mt-auto">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
              <span className="flex items-center gap-2 font-medium">
                <div className="w-2 h-2 bg-green-500 rounded-full shadow-sm shadow-green-500/50"></div>
                GDPR Compliant
              </span>
              <span className="flex items-center gap-2 font-medium">
                <div className="w-2 h-2 bg-green-500 rounded-full shadow-sm shadow-green-500/50"></div>
                DPDP Ready
              </span>
              <span className="flex items-center gap-2 font-medium">
                <div className="w-2 h-2 bg-green-500 rounded-full shadow-sm shadow-green-500/50"></div>
                HIPAA-Safe AI
              </span>
            </div>
            <div className="text-right font-medium bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Model v1.4 • Deployed 5 mins ago • All systems operational
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}