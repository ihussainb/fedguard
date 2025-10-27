'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Activity, Users, RotateCcw, TrendingUp, Play, Server, Zap, GitBranch } from "lucide-react"
import { AreaChart, Area, LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts"
import { apiService } from "@/lib/api"
import { toast } from "sonner"

interface AdminDashboardProps {
  systemState: any; // Using live systemState from props
}

export function AdminDashboard({ systemState }: AdminDashboardProps) {

  const handleStartTraining = async () => {
    try {
      const result = await apiService.triggerFullRound(); // Use the new endpoint
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success('Full training round initiated successfully');
      }
    } catch (error) {
      toast.error('Failed to start full training round');
    }
  }

  // Use live data from props
  const globalHistory = systemState?.global_model?.history || [];
  const connectedNodesCount = systemState?.banks ? Object.values(systemState.banks).filter((b: any) => b.status !== 'offline').length : 0;

  // Simulate participating_clients for the chart as backend doesn't provide historical count
  const chartMetrics = globalHistory.map((item: any) => ({
    ...item,
    participating_clients: connectedNodesCount, // Use live connected count as a proxy
  }));

  if (!systemState) {
    return <div>Loading System Status...</div>;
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
          <Button 
            onClick={handleStartTraining} 
            className="bg-blue-600 hover:bg-blue-700"
            disabled={systemState?.global_model?.is_aggregating} // Use the new flag
          >
            <Play className="h-4 w-4 mr-2" />
            Perform Full Round
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-0 shadow-md bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-blue-700 dark:text-blue-300">Global Accuracy</CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">
              {systemState?.global_model?.accuracy ? `${(systemState.global_model.accuracy * 100).toFixed(2)}%` : 'N/A'}
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-purple-700 dark:text-purple-300">Connected Nodes</CardTitle>
            <Users className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-900 dark:text-purple-100">{connectedNodesCount}</div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-green-700 dark:text-green-300">Current Round</CardTitle>
            <RotateCcw className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-900 dark:text-green-100">{systemState?.global_model?.round || 0}</div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-orange-700 dark:text-orange-300">System Status</CardTitle>
            <Zap className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <Badge variant={systemState?.is_aggregating ? 'default' : 'secondary'}>
              {systemState?.is_aggregating ? 'Aggregating' : 'Idle'}
            </Badge>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="performance" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 bg-muted/50 p-1 rounded-lg">
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="logs">System Logs</TabsTrigger>
          <TabsTrigger value="clients">Client Status</TabsTrigger>
        </TabsList>

        <TabsContent value="performance" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Activity className="h-5 w-5 text-blue-600" />Global Accuracy Progress</CardTitle>
                <CardDescription>Model performance improvement through federated learning rounds</CardDescription>
              </CardHeader>
              <CardContent>
                {chartMetrics.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={chartMetrics}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="round" />
                      <YAxis domain={[0.7, 1]} />
                      <Tooltip />
                      <Area type="monotone" dataKey="accuracy" stroke="#2563eb" fill="#2563eb" fillOpacity={0.3} strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-[300px] text-muted-foreground"><div className="text-center"><Activity className="h-12 w-12 mx-auto mb-4 opacity-50" /><p className="text-lg font-medium">No training data available</p><p className="text-sm mt-2">Start training to see performance metrics</p></div></div>
                )}
              </CardContent>
            </Card>
            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5 text-purple-600" />Client Participation</CardTitle>
                <CardDescription>Number of active clients per training round</CardDescription>
              </CardHeader>
              <CardContent>
                {chartMetrics.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={chartMetrics}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="round" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Line type="monotone" dataKey="participating_clients" stroke="#9333ea" strokeWidth={2} dot={{ fill: "#9333ea" }} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-[300px] text-muted-foreground"><div className="text-center"><Users className="h-12 w-12 mx-auto mb-4 opacity-50" /><p className="text-lg font-medium">No client data available</p><p className="text-sm mt-2">Connect clients to start training</p></div></div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="logs">
          <Card className="border-0 shadow-md">
            <CardHeader>
              <CardTitle>System Logs</CardTitle>
              <CardDescription>Real-time stream of server and client events.</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px] w-full rounded-md border p-4 font-mono text-sm">
                {systemState?.logs && systemState.logs.length > 0 ? (
                  systemState.logs.map((log: string, index: number) => (
                    <div key={index}>{log}</div>
                  ))
                ) : (
                  <p>No log entries.</p>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="clients">
          <Card className="border-0 shadow-md">
            <CardHeader>
              <CardTitle>Client Status</CardTitle>
              <CardDescription>Live status of all connected bank nodes.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {systemState?.banks && Object.entries(systemState.banks).map(([bankId, details]: [string, any]) => (
                <div key={bankId} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <GitBranch className="h-5 w-5" />
                    <div>
                      <p className="font-medium">{details.name}</p>
                      <p className="text-xs text-muted-foreground">ID: {bankId}</p>
                    </div>
                  </div>
                  <Badge variant={details.status === 'trained' ? 'default' : 'secondary'} className="capitalize">
                    {details.status}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

      </Tabs>
    </div>
  )
}
