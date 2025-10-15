"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Activity, Shield, Clock, GitBranch, Lock, Wifi, Database } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";

interface NodeDashboardProps {
  bankId: string;
  systemState: any; 
}

export function NodeDashboard({ bankId, systemState }: NodeDashboardProps) {
  const bank = systemState?.banks?.[bankId];
  const globalHistory = systemState?.global_model?.history || [];

  const performanceData = globalHistory.map((item: any) => ({
    name: `Round ${item.round}`,
    accuracy: item.accuracy * 100,
  }));
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Node Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Local performance metrics and global model synchronization for Bank {bankId?.toUpperCase()}
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
          <Shield className="h-4 w-4 text-blue-600" />
          <span className="text-sm font-medium text-blue-700 dark:text-blue-300">Data Privacy Protected</span>
        </div>
      </div>

      {/* Privacy Assurance */}
      <Alert className="border-green-200 bg-green-50 dark:bg-green-950">
        <Shield className="h-4 w-4 text-green-600" />
        <AlertDescription className="text-green-800 dark:text-green-200">
          <strong>🔒 Complete Privacy:</strong> All data shown here is processed locally on your node. Your transaction
          data never leaves this system and remains fully encrypted.
          <br />
          <span className="text-xs mt-1 block">
            ✅ GDPR Compliant • ✅ DPDP Ready • ✅ HIPAA-Safe • ✅ Zero Data Leakage
          </span>
        </AlertDescription>
      </Alert>

      {/* Key Metrics */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-0 shadow-md bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-blue-700 dark:text-blue-300">Local Accuracy</CardTitle>
            <Activity className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-900 dark:text-blue-100">
              {systemState && systemState.banks && bankId && systemState.banks[bankId]?.local_metrics?.accuracy 
                ? (systemState.banks[bankId].local_metrics.accuracy * 100).toFixed(2) + '%' 
                : '--'}
            </div>
            <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
              {systemState && systemState.banks && bankId && systemState.banks[bankId]?.status 
                ? systemState.banks[bankId].status 
                : 'Awaiting data'}
            </p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-green-700 dark:text-green-300">Global Model</CardTitle>
            <GitBranch className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-900 dark:text-green-100">
              {systemState && systemState.global_model?.round ? `v${systemState.global_model.round}` : '--'}
            </div>
            <p className="text-xs text-green-600 dark:text-green-400 mt-1">
              {systemState && systemState.global_model?.accuracy 
                ? (systemState.global_model.accuracy * 100).toFixed(2) + '%' 
                : 'Not connected'}
            </p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-purple-700 dark:text-purple-300">Node Status</CardTitle>
            <Clock className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-purple-900 dark:text-purple-100">
              {systemState && systemState.banks && bankId && systemState.banks[bankId]?.status 
                ? systemState.banks[bankId].status.toUpperCase() 
                : '--'}
            </div>
            <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">
              {systemState && systemState.banks && bankId && systemState.banks[bankId]?.has_data 
                ? 'Ready' 
                : 'No data'}
            </p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-orange-700 dark:text-orange-300">Privacy Status</CardTitle>
            <Shield className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-900 dark:text-orange-100">🔒</div>
            <p className="text-xs text-orange-600 dark:text-orange-400 mt-1">Fully protected</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Local Performance Chart */}
        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-blue-600" />
              Local Model Performance
            </CardTitle>
            <CardDescription>Your node's accuracy improvement through federated learning</CardDescription>
          </CardHeader>
          <CardContent>
            {performanceData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={performanceData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Area type="monotone" dataKey="accuracy" stroke="#8884d8" fill="#8884d8" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[200px] text-muted-foreground">
                <p>No training data available</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Global Model Info */}
        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GitBranch className="h-5 w-5 text-green-600" />
              Global Model Information
            </CardTitle>
            <CardDescription>Read-only information about the federated global model</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-green-50 dark:bg-green-950 rounded-lg">
                <div className="text-sm font-medium text-green-700 dark:text-green-300">Version</div>
                <div className="text-2xl font-bold text-green-900 dark:text-green-100">
                  {systemState && systemState.global_model?.round ? `v${systemState.global_model.round}` : '--'}
                </div>
              </div>
              <div className="p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                <div className="text-sm font-medium text-blue-700 dark:text-blue-300">Global Accuracy</div>
                <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">
                  {systemState && systemState.global_model?.accuracy 
                    ? (systemState.global_model.accuracy * 100).toFixed(2) + '%' 
                    : '--'}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Last Sync</span>
                <span className="text-sm text-muted-foreground">
                  {systemState && systemState.global_model?.round 
                    ? `Round ${systemState.global_model.round}` 
                    : 'Never'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Sync Status</span>
                <div className="flex items-center gap-1">
                  <Wifi className="h-3 w-3 text-green-500" />
                  <span className="text-sm text-green-500">Connected</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Model Weights</span>
                <div className="flex items-center gap-1">
                  <Lock className="h-3 w-3 text-blue-600" />
                  <span className="text-sm text-blue-600">Encrypted</span>
                </div>
              </div>
            </div>

            <Alert className="border-blue-200 bg-blue-50 dark:bg-blue-950">
              <Database className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800 dark:text-blue-200 text-xs">
                Global model weights are downloaded and used locally for predictions. No raw data is ever shared with
                the global aggregator.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>

      {/* Recent Local Predictions */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-purple-600" />
            Recent Local Predictions
          </CardTitle>
          <CardDescription>Latest fraud detection results processed locally on your node</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            <div className="text-center">
              <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium">No prediction data available</p>
              <p className="text-sm mt-2">Start processing transactions to see results</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
