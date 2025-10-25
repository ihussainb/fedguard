'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AreaChart, Area, LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts"
import { Activity, Users } from "lucide-react"

interface PerformanceTabContentProps {
  history: {
    round: number;
    accuracy: number;
    participating_clients?: number; // Make this optional to match backend data
  }[];
}

export function PerformanceTabContent({ history }: PerformanceTabContentProps) {
  // The backend currently doesn't provide participating_clients per round, so we'll simulate it for the chart
  // In a real scenario, the backend would provide this data.
  const formattedHistory = history.map(item => ({ ...item, participating_clients: 3 }));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Global Accuracy Progress Chart */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-blue-600" />
            Global Accuracy Progress
          </CardTitle>
          <CardDescription>Model performance improvement through federated learning rounds</CardDescription>
        </CardHeader>
        <CardContent>
          {formattedHistory.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={formattedHistory}>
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

      {/* Client Participation Chart */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-purple-600" />
            Client Participation
          </CardTitle>
          <CardDescription>Number of active clients per training round</CardDescription>
        </CardHeader>
        <CardContent>
          {formattedHistory.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={formattedHistory}>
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
  )
}
