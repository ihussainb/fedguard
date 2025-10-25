"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Activity, Users, RotateCcw, TrendingUp, GitBranch, Play, Server, Zap } from "lucide-react"
import { apiService } from "@/lib/api"
import { toast } from "sonner"
import { AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts"

interface AdminDashboardProps {
  userRole: "admin" | "node"
}

export function AdminDashboard({ userRole }: AdminDashboardProps) {
  const [serverStatus, setServerStatus] = useState<any>(null);

  useEffect(() => {
    const fetchStatus = async () => {
      const status = await apiService.getSystemStatus();
      if (status && !status.error) {
        setServerStatus(status);
      }
    };

    fetchStatus(); // Fetch immediately
    const interval = setInterval(fetchStatus, 3000); // Poll every 3 seconds

    return () => clearInterval(interval); // Cleanup on unmount
  }, []);

  const handleStartTraining = async () => {
    try {
      const result = await apiService.triggerGlobalAggregation();
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success('Global aggregation started successfully');
      }
    } catch (error) {
      toast.error('Failed to start global aggregation');
    }
  }

  const globalHistory = serverStatus?.global_model?.history || [];
  const globalMetrics = globalHistory.map((item: any) => ({
    round: item.round,
    accuracy: item.accuracy,
    participating_clients: item.participating_banks.length,
  }));

  if (!serverStatus) {
    return <div>Loading System Status...</div>; // Show loading state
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
            variant={serverStatus?.is_aggregating ? 'default' : 'secondary'} 
            className="px-3 py-1"
          >
            <div className={`w-2 h-2 rounded-full mr-2 ${serverStatus?.is_aggregating ? 'bg-green-500' : 'bg-gray-500'}`}></div>
            {serverStatus?.is_aggregating ? 'Running' : 'Idle'}
          </Badge>
          <div className="flex gap-2">
            <Button 
              onClick={handleStartTraining} 
              className="bg-green-600 hover:bg-green-700"
              disabled={serverStatus?.is_aggregating}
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
              {serverStatus?.global_model?.accuracy ? `${(serverStatus.global_model.accuracy * 100).toFixed(1)}%` : '--'}
            </div>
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
              {serverStatus && serverStatus.banks 
                ? Object.values(serverStatus.banks).filter((bank: any) => 
                    bank.status !== 'offline'
                  ).length
                : '--'}
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-green-700 dark:text-green-300">Current Round</CardTitle>
            <RotateCcw className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-900 dark:text-green-100">
              {serverStatus?.global_model?.round || '--'}
            </div>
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
              <div className={`w-2 h-2 rounded-full ${serverStatus?.is_aggregating ? 'bg-green-500' : 'bg-gray-500'}`}></div>
              <span className="text-lg font-semibold text-orange-900 dark:text-orange-100">
                {serverStatus?.is_aggregating ? 'Running' : 'Idle'}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="performance" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="logs">System Logs</TabsTrigger>
          <TabsTrigger value="clients">Client Status</TabsTrigger>
        </TabsList>

        <TabsContent value="performance">
            <Card>
              <CardHeader>
                <CardTitle>Global Accuracy Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={globalMetrics}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="round" />
                      <YAxis domain={[0, 1]} />
                      <Tooltip />
                      <Area type="monotone" dataKey="accuracy" stroke="#8884d8" fill="#8884d8" />
                    </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
        </TabsContent>

        <TabsContent value="clients">
            <Card>
                <CardHeader>
                    <CardTitle>Client Status</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {serverStatus && serverStatus.banks && Object.entries(serverStatus.banks).map(([bankId, details]: [string, any]) => (
                        <div key={bankId} className="flex items-center justify-between p-4 border rounded-lg">
                            <div className="flex items-center gap-3">
                            <div className={`w-3 h-3 rounded-full ${details.status === 'online' || details.status === 'ready' || details.status === 'trained' ? 'bg-green-500' : 'bg-gray-500'}`}></div>
                            <div>
                                <p className="font-medium">{details.name}</p>
                            </div>
                            </div>
                            <p className="text-sm font-medium capitalize">{details.status}</p>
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
