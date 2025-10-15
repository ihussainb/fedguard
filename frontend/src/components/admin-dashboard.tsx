"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts"
import { 
  Activity, 
  Users, 
  RotateCcw, 
  TrendingUp, 
  GitBranch, 
  CheckCircle, 
  Shield, 
  Clock,
  Play,
  Square,
  Download,
  Upload,
  Server,
  Database,
  AlertCircle,
  Zap
} from "lucide-react"
import { apiService, type ServerStatus, type GlobalMetrics } from "@/lib/api"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"

interface AdminDashboardProps {
  userRole: "admin" | "node"
  systemState?: any
}

export function AdminDashboard({ userRole, systemState }: AdminDashboardProps) {
  const [isTraining, setIsTraining] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isLoading] = useState(false) // We're getting data from props, so not loading

  // Extract data from systemState
  const serverStatus = systemState || null;
  const globalHistory = systemState?.global_model?.history || [];

  // Convert the global history to the format expected by the chart
  const globalMetrics = globalHistory.map((item: any) => ({
    round: item.round,
    accuracy: item.accuracy,
    participating_clients: item.participating_banks.length, // Correctly use the length of the array
    timestamp: new Date().toISOString() // Using current time for demo
  }));

  const handleStartTraining = async () => {
    try {
      const result = await apiService.triggerGlobalAggregation();
      if (result.error) {
        toast.error(result.error);
      } else {
        setIsTraining(true);
        toast.success('Global aggregation started successfully');
      }
    } catch (error) {
      console.error('Failed to start global aggregation:', error);
      toast.error('Failed to start global aggregation');
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Running': return 'bg-green-500'
      case 'Finished': return 'bg-blue-500'
      case 'Error': return 'bg-red-500'
      default: return 'bg-gray-500'
    }
  }

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'Running': return 'default'
      case 'Finished': return 'secondary'
      case 'Error': return 'destructive'
      default: return 'outline'
    }
  }

  if (userRole === "node") {
    // For node users, we'll return a simple placeholder since the main layout handles this
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Node Dashboard</h1>
            <p className="text-muted-foreground mt-1">
              Local performance metrics and global model synchronization status
            </p>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
            <Shield className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-medium text-blue-700 dark:text-blue-300">Data Privacy Protected</span>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-0 shadow-md bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-blue-700 dark:text-blue-300">Node Status</CardTitle>
              <Server className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-lg font-semibold text-blue-900 dark:text-blue-100">Connected</span>
              </div>
              <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">Ready for training</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-md bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-green-700 dark:text-green-300">Local Accuracy</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-900 dark:text-green-100">
                {systemState && systemState.banks && Object.keys(systemState.banks).length > 0 
                  ? Object.values(systemState.banks).map((bank: any) => 
                      bank.local_metrics?.accuracy 
                        ? (bank.local_metrics.accuracy * 100).toFixed(1) + '%' 
                        : '--'
                    ).join(', ') 
                  : '--'}
              </div>
              <p className="text-xs text-green-600 dark:text-green-400 mt-1">Last round</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-md bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-purple-700 dark:text-purple-300">Connected Nodes</CardTitle>
              <Database className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-900 dark:text-purple-100">
                {systemState && systemState.banks 
                  ? Object.keys(systemState.banks).length
                  : '--'}
              </div>
              <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">Active participants</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-md bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-orange-700 dark:text-orange-300">Privacy</CardTitle>
              <Shield className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-900 dark:text-orange-100">🔒</div>
              <p className="text-xs text-orange-600 dark:text-orange-400 mt-1">Fully protected</p>
            </CardContent>
          </Card>
        </div>

        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-blue-600" />
              Data Management
            </CardTitle>
            <CardDescription>Upload your local training data to participate in federated learning</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
              <Upload className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p className="text-lg font-medium mb-2">Upload Training Data</p>
              <p className="text-sm text-muted-foreground mb-4">
                Upload your CSV file with transaction data (fraud detection dataset)
              </p>
              <Button>
                <Upload className="h-4 w-4 mr-2" />
                Select CSV File
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Global Overview</h1>
          <p className="text-muted-foreground mt-1">
            Monitor federated learning performance across all participating institutions
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge 
            variant={systemState?.is_aggregating ? 'default' : 'secondary'} 
            className="px-3 py-1"
          >
            <div className={`w-2 h-2 rounded-full mr-2 ${systemState?.is_aggregating ? 'bg-green-500' : 'bg-gray-500'}`}></div>
            {systemState?.is_aggregating ? 'Running' : 'Idle'}
          </Badge>
          <div className="flex gap-2">
            <Button 
              onClick={handleStartTraining} 
              className="bg-green-600 hover:bg-green-700"
              disabled={systemState?.is_aggregating}
            >
              <Play className="h-4 w-4 mr-2" />
              Start Global Aggregation
            </Button>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-0 shadow-md bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-blue-700 dark:text-blue-300">
              Global Accuracy
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-900 dark:text-blue-100">
              {systemState?.global_model?.accuracy ? `${(systemState.global_model.accuracy * 100).toFixed(1)}%` : '--'}
            </div>
            <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
              {'Global performance'}
            </p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-purple-700 dark:text-purple-300">
              Connected Nodes
            </CardTitle>
            <Users className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-purple-900 dark:text-purple-100">
              {systemState && systemState.banks 
                ? Object.values(systemState.banks).filter(bank => 
                    bank.status !== 'offline'
                  ).length
                : '--'}
            </div>
            <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">
              {'Active participants'}
            </p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-green-700 dark:text-green-300">Current Round</CardTitle>
            <RotateCcw className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-900 dark:text-green-100">
              {systemState?.global_model?.round || '--'}
            </div>
            <p className="text-xs text-green-600 dark:text-green-400 mt-1">
              {'Training round'}
            </p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-orange-700 dark:text-orange-300">
              System Status
            </CardTitle>
            <Zap className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${systemState?.is_aggregating ? 'bg-green-500' : 'bg-gray-500'}`}></div>
              <span className="text-lg font-semibold text-orange-900 dark:text-orange-100">
                {systemState?.is_aggregating ? 'Running' : 'Idle'}
              </span>
            </div>
            <p className="text-xs text-orange-600 dark:text-orange-400 mt-1">
              {'All systems operational'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Monitoring */}
      <Tabs defaultValue="performance" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="logs">System Logs</TabsTrigger>
          <TabsTrigger value="clients">Client Status</TabsTrigger>
        </TabsList>

        <TabsContent value="performance" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-blue-600" />
                  Global Accuracy Progress
                </CardTitle>
                <CardDescription>Model performance improvement through federated learning rounds</CardDescription>
              </CardHeader>
              <CardContent>
                {globalMetrics.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={globalMetrics}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="round" />
                      <YAxis domain={[0.7, 1]} />
                      <Tooltip />
                      <Area 
                        type="monotone" 
                        dataKey="accuracy" 
                        stroke="#2563eb" 
                        fill="#2563eb" 
                        fillOpacity={0.3}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                    <div className="text-center">
                      <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p className="text-lg font-medium">No training data available</p>
                      <p className="text-sm mt-2">Start training to see performance metrics</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-purple-600" />
                  Client Participation
                </CardTitle>
                <CardDescription>Number of active clients per training round</CardDescription>
              </CardHeader>
              <CardContent>
                {globalMetrics.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={globalMetrics}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="round" />
                      <YAxis />
                      <Tooltip />
                      <Line 
                        type="monotone" 
                        dataKey="participating_clients" 
                        stroke="#9333ea" 
                        strokeWidth={2}
                        dot={{ fill: "#9333ea" }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                    <div className="text-center">
                      <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p className="text-lg font-medium">No client data available</p>
                      <p className="text-sm mt-2">Connect clients to start training</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="logs" className="space-y-6">
          <Card className="border-0 shadow-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GitBranch className="h-5 w-5 text-green-600" />
                System Logs
              </CardTitle>
              <CardDescription>Real-time system events and training progress</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px] w-full rounded-md border p-4">
                <div className="space-y-2">
                  {/* Add sample system logs based on system state */}
                  {systemState && (
                    <>
                      <div className="flex items-start gap-2 text-sm">
                        <Clock className="h-4 w-4 mt-0.5 text-muted-foreground flex-shrink-0" />
                        <span className="text-muted-foreground">System initialized - {new Date().toLocaleTimeString()}</span>
                      </div>
                      <div className="flex items-start gap-2 text-sm">
                        <Clock className="h-4 w-4 mt-0.5 text-muted-foreground flex-shrink-0" />
                        <span className="text-muted-foreground">Bank A connected - Online</span>
                      </div>
                      <div className="flex items-start gap-2 text-sm">
                        <Clock className="h-4 w-4 mt-0.5 text-muted-foreground flex-shrink-0" />
                        <span className="text-muted-foreground">Bank B connected - Online</span>
                      </div>
                      <div className="flex items-start gap-2 text-sm">
                        <Clock className="h-4 w-4 mt-0.5 text-muted-foreground flex-shrink-0" />
                        <span className="text-muted-foreground">Bank C connected - Online</span>
                      </div>
                      <div className="flex items-start gap-2 text-sm">
                        <Clock className="h-4 w-4 mt-0.5 text-muted-foreground flex-shrink-0" />
                        <span className="text-muted-foreground">Current Round: {systemState.global_model.round || 0}</span>
                      </div>
                      <div className="flex items-start gap-2 text-sm">
                        <Clock className="h-4 w-4 mt-0.5 text-muted-foreground flex-shrink-0" />
                        <span className="text-muted-foreground">Global Accuracy: {(systemState.global_model.accuracy * 100).toFixed(2)}%</span>
                      </div>
                    </>
                  )}
                  {(systemState?.is_aggregating || systemState?.global_model?.round > 0) && (
                    <div className="flex items-start gap-2 text-sm">
                      <Clock className="h-4 w-4 mt-0.5 text-muted-foreground flex-shrink-0" />
                      <span className="text-muted-foreground">Global aggregation in progress...</span>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="clients" className="space-y-6">
          <Card className="border-0 shadow-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Server className="h-5 w-5 text-orange-600" />
                Client Status
              </CardTitle>
              <CardDescription>Connected client nodes and their status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {systemState && systemState.banks && Object.entries(systemState.banks).map(([bankId, details]: [string, any]) => (
                  <div key={bankId} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className={`w-3 h-3 rounded-full ${
                        details.status === 'online' || details.status === 'ready' || details.status === 'trained' 
                          ? 'bg-green-500' 
                          : details.status === 'training' 
                            ? 'bg-yellow-500' 
                            : details.status === 'error' 
                              ? 'bg-red-500' 
                              : 'bg-gray-500'
                      }`}></div>
                      <div>
                        <p className="font-medium">{details.name || `Bank ${bankId.toUpperCase()}`}</p>
                        <p className="text-sm text-muted-foreground">Client {bankId}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium capitalize">{details.status}</p>
                      <p className="text-xs text-muted-foreground">
                        {details.has_data ? 'Has data' : 'No data'}
                        {details.local_metrics && details.local_metrics.accuracy 
                          ? ` • ${(details.local_metrics.accuracy * 100).toFixed(2)}%` 
                          : ''}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}