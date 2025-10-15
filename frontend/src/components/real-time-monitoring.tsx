"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell
} from "recharts"
import { 
  Activity, 
  Users, 
  RotateCcw, 
  TrendingUp, 
  GitBranch, 
  CheckCircle, 
  Shield, 
  Clock,
  Server,
  Database,
  Zap,
  AlertTriangle,
  Wifi,
  WifiOff,
  Cpu,
  HardDrive
} from "lucide-react"
import { getSystemStatus, getSystemLogs } from "@/lib/api";

interface RealTimeMonitoringProps {
  userRole: "admin" | "node"
  nodeId?: string
}

export function RealTimeMonitoring({ userRole, nodeId }: RealTimeMonitoringProps) {
  const [serverStatus, setServerStatus] = useState<ServerStatus | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [globalMetrics, setGlobalMetrics] = useState<GlobalMetrics[]>([]);
  const [clientMetrics, setClientMetrics] = useState<ClientMetrics[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  useEffect(() => {
    const fetchData = async () => {
      try {
        const status = await getSystemStatus();
        setServerStatus(status);

        const fetchedLogs = await getSystemLogs();
        setLogs(fetchedLogs);

        if (status?.global_model?.history) {
          setGlobalMetrics(status.global_model.history);
        }

        if (userRole === 'admin' && status?.banks) {
          const clientData = Object.entries(status.banks).map(([id, bank]) => ({
            client_id: id,
            name: bank.name,
            status: bank.status,
            accuracy: bank.local_metrics?.accuracy || 0,
            data_size: bank.local_metrics?.num_samples || 0,
            loss: bank.local_metrics?.loss || 0,
            last_updated: new Date().toISOString(),
          }));
          setClientMetrics(clientData);
        }

        setLastUpdate(new Date());
      } catch (error) {
        console.error('Failed to fetch monitoring data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
    const intervalId = setInterval(fetchData, 3000);
    return () => clearInterval(intervalId);
  }, [userRole]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Running': return 'text-green-600'
      case 'Finished': return 'text-blue-600'
      case 'Error': return 'text-red-600'
      default: return 'text-gray-600'
    }
  }

  const getConnectionStatus = (connected: boolean) => {
    return connected ? (
      <div className="flex items-center gap-2 text-green-600">
        <Wifi className="h-4 w-4" />
        <span className="text-sm">Connected</span>
      </div>
    ) : (
      <div className="flex items-center gap-2 text-red-600">
        <WifiOff className="h-4 w-4" />
        <span className="text-sm">Disconnected</span>
      </div>
    )
  }

  const formatTimeAgo = (date: Date) => {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000)
    if (seconds < 60) return `${seconds}s ago`
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    return `${hours}h ago`
  }

  const pieData = clientMetrics.map(client => ({
    name: client.client_id,
    value: client.data_size,
    accuracy: client.accuracy
  }))

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042']

  if (userRole === "node") {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Node Monitoring</h1>
            <p className="text-muted-foreground mt-1">
              Real-time status and performance metrics for your local node
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            Last updated: {formatTimeAgo(lastUpdate)}
          </div>
        </div>

        {/* Node Status Overview */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-0 shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Connection Status</CardTitle>
              <Wifi className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {getConnectionStatus(true)}
              <p className="text-xs text-muted-foreground mt-1">To global server</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Local Accuracy</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">87.3%</div>
              <p className="text-xs text-muted-foreground mt-1">+2.1% from last round</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">CPU Usage</CardTitle>
              <Cpu className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">42%</div>
              <Progress value={42} className="mt-2 h-2" />
            </CardContent>
          </Card>

          <Card className="border-0 shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Memory Usage</CardTitle>
              <HardDrive className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">3.2GB</div>
              <p className="text-xs text-muted-foreground mt-1">of 8GB total</p>
            </CardContent>
          </Card>
        </div>

        {/* Training Progress */}
        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-blue-600" />
              Training Progress
            </CardTitle>
            <CardDescription>Current federated learning round progress</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Round 3</span>
                <span className="text-sm text-muted-foreground">75% Complete</span>
              </div>
              <Progress value={75} className="h-3" />
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold text-blue-600">5</p>
                  <p className="text-xs text-muted-foreground">Epochs</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-green-600">0.234</p>
                  <p className="text-xs text-muted-foreground">Current Loss</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-purple-600">2,847</p>
                  <p className="text-xs text-muted-foreground">Samples</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GitBranch className="h-5 w-5 text-green-600" />
              Recent Activity
            </CardTitle>
            <CardDescription>Latest events and logs from your node</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px] w-full">
              <div className="space-y-3">
                {[
                  { time: '2 min ago', message: 'Local training epoch 5 completed', type: 'success' },
                  { time: '5 min ago', message: 'Received global model v1.3', type: 'info' },
                  { time: '8 min ago', message: 'Started local training for round 3', type: 'info' },
                  { time: '12 min ago', message: 'Model parameters uploaded successfully', type: 'success' },
                  { time: '15 min ago', message: 'Connected to federated server', type: 'success' },
                ].map((activity, index) => (
                  <div key={index} className="flex items-start gap-3 text-sm">
                    <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${
                      activity.type === 'success' ? 'bg-green-500' : 'bg-blue-500'
                    }`}></div>
                    <div className="flex-1">
                      <p className="text-muted-foreground">{activity.message}</p>
                      <p className="text-xs text-muted-foreground mt-1">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Real-Time Monitoring</h1>
          <p className="text-muted-foreground mt-1">
            Live monitoring of the federated learning system across all nodes
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" />
          Last updated: {formatTimeAgo(lastUpdate)}
        </div>
      </div>

      {/* System Overview */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-0 shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Status</CardTitle>
            <Server className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                serverStatus?.is_aggregating ? 'bg-green-500' : 'bg-gray-500'
              }`}></div>
              <span className={`text-lg font-semibold ${serverStatus?.is_aggregating ? 'text-green-600' : 'text-gray-600'}`}>
                {serverStatus?.is_aggregating ? "Aggregating" : "Idle"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {serverStatus?.is_aggregating ? 'Global model update in progress' : 'System is operational'}
            </p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Nodes</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{serverStatus?.banks ? Object.values(serverStatus.banks).filter(b => b.status !== 'offline').length : 0}</div>
            <p className="text-xs text-muted-foreground mt-1">of {serverStatus?.banks ? Object.keys(serverStatus.banks).length : 0} total nodes</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Round</CardTitle>
            <RotateCcw className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{serverStatus?.global_model?.round || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">of 10 planned rounds</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Global Accuracy</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {serverStatus?.global_model ? `${(serverStatus.global_model.accuracy * 100).toFixed(1)}%` : '--'}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {globalMetrics.length > 1 ? `+${((globalMetrics[globalMetrics.length - 1].accuracy - globalMetrics[globalMetrics.length - 2].accuracy) * 100).toFixed(1)}% from last round` : 'Baseline'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Monitoring */}
      <Tabs defaultValue="performance" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="clients">Clients</TabsTrigger>
          <TabsTrigger value="network">Network</TabsTrigger>
          <TabsTrigger value="logs">Activity Log</TabsTrigger>
        </TabsList>

        <TabsContent value="performance" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-blue-600" />
                  Accuracy Progress
                </CardTitle>
                <CardDescription>Global model accuracy over training rounds</CardDescription>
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
                      <p className="text-lg font-medium">No performance data</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-5 w-5 text-purple-600" />
                  Data Distribution
                </CardTitle>
                <CardDescription>Training data size across client nodes</CardDescription>
              </CardHeader>
              <CardContent>
                {clientMetrics.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, value }) => `${name}: ${value}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                    <div className="text-center">
                      <Database className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p className="text-lg font-medium">No client data</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="clients" className="space-y-6">
          <Card className="border-0 shadow-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-green-600" />
                Client Status Overview
              </CardTitle>
              <CardDescription>Real-time status and performance of all client nodes</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {clientMetrics.map((client) => (
                  <div key={client.client_id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${client.status === 'offline' ? 'bg-gray-400' : 'bg-green-500'}`}></div>
                        <div>
                          <p className="font-medium">{client.name || `Bank ${client.client_id.toUpperCase()}`}</p>
                          <p className="text-sm text-muted-foreground">
                            Last updated: {formatTimeAgo(new Date(client.last_updated))}
                          </p>
                        </div>
                      </div>
                      <Badge variant={client.status === 'offline' ? 'outline' : 'default'} className="capitalize">
                        {client.status}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-4 gap-4 text-center">
                      <div>
                        <p className="text-lg font-bold text-blue-600">
                          {(client.accuracy * 100).toFixed(1)}%
                        </p>
                        <p className="text-xs text-muted-foreground">Accuracy</p>
                      </div>
                      <div>
                        <p className="text-lg font-bold text-green-600">
                          {client.loss.toFixed(3)}
                        </p>
                        <p className="text-xs text-muted-foreground">Loss</p>
                      </div>
                      <div>
                        <p className="text-lg font-bold text-purple-600">
                          {client.data_size.toLocaleString()}
                        </p>
                        <p className="text-xs text-muted-foreground">Samples</p>
                      </div>
                      <div>
                        <p className="text-lg font-bold text-orange-600">
                          {client.last_updated.split('T')[1].split(':')[0]}h
                        </p>
                        <p className="text-xs text-muted-foreground">Last Sync</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="network" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-yellow-600" />
                  Network Traffic
                </CardTitle>
                <CardDescription>Data transfer between nodes and server</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Upload Rate</span>
                    <span className="text-sm font-medium">2.4 MB/s</span>
                  </div>
                  <Progress value={75} className="h-2" />
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Download Rate</span>
                    <span className="text-sm font-medium">1.8 MB/s</span>
                  </div>
                  <Progress value={60} className="h-2" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-blue-600" />
                  Security Status
                </CardTitle>
                <CardDescription>Encryption and security metrics</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span className="text-sm">TLS Encryption Active</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span className="text-sm">All Connections Verified</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span className="text-sm">Data Privacy Protected</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-yellow-500" />
                    <span className="text-sm">Certificate expires in 30 days</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="logs" className="space-y-6">
          <Card className="border-0 shadow-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GitBranch className="h-5 w-5 text-orange-600" />
                System Activity Log
              </CardTitle>
              <CardDescription>Real-time events from the federated learning system</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px] w-full">
                <div className="space-y-2">
                  {logs && logs.length > 0 ? (
                    logs.map((log, index) => (
                      <div key={index} className="flex items-start gap-2 text-sm">
                        <Clock className="h-4 w-4 mt-0.5 text-muted-foreground flex-shrink-0" />
                        <span className="text-muted-foreground">{log}</span>
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground">
                      <p>No system logs available yet. Start a training round to see events.</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}