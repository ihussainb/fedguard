'use client'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts"

interface ClientParticipationChartProps {
  banks: {
    [key: string]: {
      name: string;
      status: string;
    };
  };
}

const STATUS_COLORS: { [key: string]: string } = {
  trained: "hsl(var(--primary))",
  ready: "hsl(var(--secondary-foreground))",
  online: "hsl(var(--muted-foreground))",
  offline: "hsl(var(--destructive))",
  training: "hsl(var(--info))",
};

export function ClientParticipationChart({ banks }: ClientParticipationChartProps) {
  const statusCounts = Object.values(banks).reduce((acc, bank) => {
    acc[bank.status] = (acc[bank.status] || 0) + 1;
    return acc;
  }, {} as { [key: string]: number });

  const data = Object.entries(statusCounts).map(([status, count]) => ({
    name: status.charAt(0).toUpperCase() + status.slice(1),
    value: count,
  }));

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Client Participation Status</CardTitle>
        <CardDescription>Real-time status of all client nodes.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-80 w-full">
          <ResponsiveContainer>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
                nameKey="name"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.name.toLowerCase()] || "#8884d8"} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--background))",
                  borderColor: "hsl(var(--border))",
                }}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
