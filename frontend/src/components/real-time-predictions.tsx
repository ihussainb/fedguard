"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Activity, AlertTriangle, Shield, Play, Pause, Globe, Wifi } from "lucide-react"

interface RealTimePredictionsProps {
  nodeId?: string
}

export function RealTimePredictions({ nodeId = "NODE_A" }: RealTimePredictionsProps) {
  const [isStreaming, setIsStreaming] = useState(false)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {nodeId ? "Local Fraud Predictions" : "Real-Time Predictions"}
          </h1>
          <p className="text-muted-foreground mt-1">
            {nodeId
              ? `Local fraud detection for ${nodeId} using global federated model weights`
              : "Live fraud detection stream for all nodes using global federated model"}
          </p>
        </div>
        <Button
          onClick={() => setIsStreaming(!isStreaming)}
          variant={isStreaming ? "destructive" : "default"}
          className="gap-2"
          disabled
        >
          {isStreaming ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {isStreaming ? "Pause Stream" : "Resume Stream"}
        </Button>
      </div>

      {nodeId && (
        <Alert className="border-blue-200 bg-blue-50 dark:bg-blue-950">
          <Shield className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800 dark:text-blue-200">
            <strong>🔒 Local Processing:</strong> All predictions are processed locally using global model weights. Your
            transaction data never leaves this node and remains fully encrypted.
          </AlertDescription>
        </Alert>
      )}

      {/* Global Model Info */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-0 shadow-md bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-600 rounded-lg">
                <Globe className="h-5 w-5 text-white" />
              </div>
              <div>
                <div className="text-sm font-medium text-blue-700 dark:text-blue-300">Global Model</div>
                <div className="text-lg font-bold text-blue-900 dark:text-blue-100">--</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-600 rounded-lg">
                <Wifi className="h-5 w-5 text-white" />
              </div>
              <div>
                <div className="text-sm font-medium text-green-700 dark:text-green-300">Last Synced</div>
                <div className="text-lg font-bold text-green-900 dark:text-green-100">--</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-600 rounded-lg">
                <Activity className="h-5 w-5 text-white" />
              </div>
              <div>
                <div className="text-sm font-medium text-purple-700 dark:text-purple-300">Global Accuracy</div>
                <div className="text-lg font-bold text-purple-900 dark:text-purple-100">--</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-600 rounded-lg">
                <Activity className="h-5 w-5 text-white" />
              </div>
              <div>
                <div className="text-sm font-medium text-orange-700 dark:text-orange-300">Node Status</div>
                <div className="text-lg font-bold text-orange-900 dark:text-orange-100">--</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold">--</div>
                <div className="text-sm text-muted-foreground">Total Processed</div>
              </div>
              <Activity className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-red-600">--</div>
                <div className="text-sm text-muted-foreground">Fraudulent</div>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-green-600">--</div>
                <div className="text-sm text-muted-foreground">Normal</div>
              </div>
              <Shield className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Live Transaction Stream */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-blue-600" />
            Live Transaction Stream
            <div className="h-2 w-2 bg-gray-400 rounded-full"></div>
          </CardTitle>
          <CardDescription>
            Real-time fraud detection results • Data privacy maintained • Only predictions shared
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            <div className="text-center">
              <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium">Stream not available</p>
              <p className="text-sm mt-2">Connect to backend to start real-time predictions</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}