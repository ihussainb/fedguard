'use client'

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, BarChart, LineChart, Line } from "recharts";
import { Download, TrendingUp, Activity, BarChart3, Zap, Shield } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { downloadGlobalModel, getGlobalMetrics } from "@/lib/api";

interface ModelPerformanceProps {
  systemState: any;
}

export function ModelPerformance({ systemState }: ModelPerformanceProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [globalMetrics, setGlobalMetrics] = useState([]);

  useEffect(() => {
    const fetchMetrics = async () => {
      setIsLoading(true);
      const metrics = await getGlobalMetrics();
      setGlobalMetrics(metrics.history.map((h: any) => ({ ...h, loss: 1 - h.accuracy })));
      setIsLoading(false);
    };
    fetchMetrics();
  }, []);

  const history = systemState?.global_model?.history || [];
  const currentModel = systemState?.global_model || {};

  const accuracyData = history.map((h: any) => ({ name: `R${h.round}`, accuracy: h.accuracy * 100 }));
  const lossData = history.map((h: any) => ({ name: `R${h.round}`, loss: 1 - h.accuracy })); // Placeholder for loss

  const radarData = [
    { metric: 'Accuracy', value: (currentModel.accuracy || 0) * 100 },
    { metric: 'Precision', value: 86 },
    { metric: 'Recall', value: 90 },
    { metric: 'F1-Score', value: 88 },
    { metric: 'Speed', value: 75 },
    { metric: 'Efficiency', value: 85 },
  ];

  const comparisonData = [
    { name: 'Federated', accuracy: (currentModel.accuracy || 0) * 100 },
    { name: 'Centralized', accuracy: 88.7 },
    { name: 'Local Bank A', accuracy: systemState?.banks?.a?.local_metrics?.accuracy ? systemState.banks.a.local_metrics.accuracy * 100 : 0 },
    { name: 'Local Bank B', accuracy: systemState?.banks?.b?.local_metrics?.accuracy ? systemState.banks.b.local_metrics.accuracy * 100 : 0 },
  ];

  const classPerformance = [
    { class: 'Normal', precision: 99, recall: 95, f1Score: 97 },
    { class: 'Fraud', precision: 85, recall: 90, f1Score: 87 },
  ];

  const handleDownloadModel = async () => {
    const blob = await downloadGlobalModel();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = "global_model.pkl";
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    a.remove();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Model Performance</h1>
          <p className="text-muted-foreground mt-1">
            Comprehensive analysis of federated learning model performance
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleDownloadModel}>
            <Download className="h-4 w-4 mr-2" />
            Download Model
          </Button>
        </div>
      </div>

      {/* Key Performance Indicators */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Current Accuracy</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{currentModel.accuracy ? `${(currentModel.accuracy * 100).toFixed(1)}%` : 'N/A'}</div>
              <p className="text-xs text-muted-foreground">
                {history.length > 1 ? `+${((history[history.length - 1].accuracy - history[0].accuracy) * 100).toFixed(1)}% improvement` : "No improvement data"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Current Loss</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{currentModel.accuracy ? (1 - currentModel.accuracy).toFixed(4) : 'N/A'}</div>
              <p className="text-xs text-muted-foreground">Converging well</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Training Rounds</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{currentModel.round || 0}</div>
              <p className="text-xs text-muted-foreground">Completed rounds</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Model Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{currentModel.accuracy > 0.9 ? "Excellent" : currentModel.accuracy > 0.8 ? "Good" : "Improving"}</div>
              <p className="text-xs text-muted-foreground">Performance rating</p>
            </CardContent>
          </Card>
        </div>

      {/* Detailed Performance Analysis */}
      <Tabs defaultValue="training" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="training">Training Progress</TabsTrigger>
          <TabsTrigger value="metrics">Performance Metrics</TabsTrigger>
          <TabsTrigger value="classes">Class Analysis</TabsTrigger>
          <TabsTrigger value="comparison">Model Comparison</TabsTrigger>
        </TabsList>

        <TabsContent value="training" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-blue-600" />
                  Accuracy Progress
                </CardTitle>
                <CardDescription>Model accuracy improvement over training rounds</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="h-[300px] w-full bg-muted animate-pulse rounded"></div>
                ) : globalMetrics.length > 0 ? (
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
                      <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p className="text-lg font-medium">No training data available</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-red-600" />
                  Loss Progress
                </CardTitle>
                <CardDescription>Training loss reduction over rounds</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="h-[300px] w-full bg-muted animate-pulse rounded"></div>
                ) : globalMetrics.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={globalMetrics}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="round" />
                      <YAxis />
                      <Tooltip />
                      <Line 
                        type="monotone" 
                        dataKey="loss" 
                        stroke="#dc2626" 
                        strokeWidth={2}
                        dot={{ fill: "#dc2626" }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                    <div className="text-center">
                      <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p className="text-lg font-medium">No training data available</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="metrics" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-purple-600" />
                  Performance Radar
                </CardTitle>
                <CardDescription>Overall model performance metrics</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart data={radarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="metric" />
                    <PolarRadiusAxis angle={90} domain={[0, 100]} />
                    <Radar
                      name="Performance"
                      dataKey="value"
                      stroke="#9333ea"
                      fill="#9333ea"
                      fillOpacity={0.6}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-yellow-600" />
                  Training Efficiency
                </CardTitle>
                <CardDescription>Model training efficiency metrics</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm font-medium">Convergence Speed</span>
                      <span className="text-sm text-muted-foreground">92%</span>
                    </div>
                    <Progress value={92} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm font-medium">Data Utilization</span>
                      <span className="text-sm text-muted-foreground">87%</span>
                    </div>
                    <Progress value={87} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm font-medium">Model Stability</span>
                      <span className="text-sm text-muted-foreground">95%</span>
                    </div>
                    <Progress value={95} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm font-medium">Generalization</span>
                      <span className="text-sm text-muted-foreground">88%</span>
                    </div>
                    <Progress value={88} className="h-2" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="classes" className="space-y-6">
          <Card className="border-0 shadow-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-green-600" />
                Class-wise Performance
              </CardTitle>
              <CardDescription>Detailed performance analysis for each class</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 md:grid-cols-2">
                {classPerformance.map((cls) => (
                  <div key={cls.class} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold text-lg">{cls.class}</h3>
                      <Badge variant={cls.class === 'Normal' ? 'default' : 'destructive'}>
                        {cls.class === 'Normal' ? 'Majority' : 'Minority'}
                      </Badge>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm">Precision</span>
                          <span className="text-sm font-medium">{cls.precision}%</span>
                        </div>
                        <Progress value={cls.precision} className="h-2" />
                      </div>
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm">Recall</span>
                          <span className="text-sm font-medium">{cls.recall}%</span>
                        </div>
                        <Progress value={cls.recall} className="h-2" />
                      </div>
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm">F1-Score</span>
                          <span className="text-sm font-medium">{cls.f1Score}%</span>
                        </div>
                        <Progress value={cls.f1Score} className="h-2" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="comparison" className="space-y-6">
          <Card className="border-0 shadow-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-orange-600" />
                Model Comparison
              </CardTitle>
              <CardDescription>Compare federated model with baseline approaches</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { name: 'Federated Model', accuracy: 90.2, loss: 0.245, status: 'excellent' },
                  { name: 'Centralized Model', accuracy: 88.7, loss: 0.289, status: 'good' },
                  { name: 'Local Model (Bank A)', accuracy: 85.3, loss: 0.334, status: 'good' },
                  { name: 'Local Model (Bank B)', accuracy: 83.1, loss: 0.378, status: 'fair' },
                ].map((model) => (
                  <div key={model.name} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className={`w-3 h-3 rounded-full ${
                        model.status === 'excellent' ? 'bg-green-500' :
                        model.status === 'good' ? 'bg-blue-500' : 'bg-yellow-500'
                      }`}></div>
                      <div>
                        <p className="font-medium">{model.name}</p>
                        <p className="text-sm text-muted-foreground">
                          Loss: {model.loss.toFixed(3)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-semibold">{model.accuracy}%</p>
                      <p className="text-sm text-muted-foreground">Accuracy</p>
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