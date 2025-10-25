"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { ResponsiveContainer, LineChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, Line } from "recharts"

interface GlobalAccuracyChartProps {
  data: {
    round: number;
    accuracy: number;
  }[];
}

export function GlobalAccuracyChart({ data }: GlobalAccuracyChartProps) {
  const formattedData = data.map(item => ({
    name: `Round ${item.round}`,
    accuracy: item.accuracy * 100, // Convert to percentage
  }));

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Global Model Accuracy</CardTitle>
        <CardDescription>Accuracy of the global model after each aggregation round.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-80 w-full">
          <ResponsiveContainer>
            <LineChart
              data={formattedData}
              margin={{
                top: 5,
                right: 30,
                left: 20,
                bottom: 5,
              }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis unit="%" domain={[0, 100]} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--background))",
                  borderColor: "hsl(var(--border))",
                }}
                formatter={(value: number) => [`${value.toFixed(2)}%`, "Accuracy"]}
              />
              <Legend />
              <Line type="monotone" dataKey="accuracy" stroke="hsl(var(--primary))" strokeWidth={2} activeDot={{ r: 8 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
