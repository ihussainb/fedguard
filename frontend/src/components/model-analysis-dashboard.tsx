import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { apiService } from '@/lib/api'; // Assuming apiService is updated

interface ModelVersion {
    version: string;
    stage: string;
    accuracy: number;
    created_at: number;
}

export function ModelAnalysisDashboard() {
    const [models, setModels] = useState<ModelVersion[]>([]);
    const [selectedModel, setSelectedModel] = useState<string>('Production');
    const [prediction, setPrediction] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [transactionInput, setTransactionInput] = useState('');

    useEffect(() => {
        const fetchModels = async () => {
            const modelList = await apiService.getAvailableModels();
            if (modelList && !modelList.error) {
                setModels(modelList);
            }
        };
        fetchModels();
    }, []);

    const handlePredict = async () => {
        if (!transactionInput.trim()) {
            setPrediction({ error: 'Transaction data cannot be empty.' });
            setIsLoading(false);
            return;
        }
        try {
            setIsLoading(true);
            const parsedTransaction = JSON.parse(transactionInput);
            const result = await apiService.getDynamicPrediction(parsedTransaction, selectedModel);
            setPrediction(result);
        } catch (error) {
            console.error("Prediction failed:", error);
            setPrediction({ error: 'Invalid transaction format or prediction failed.' });
        }
        setIsLoading(false);
    };

    const formatChartData = (contributions: any) => {
        if (!contributions) return [];
        return Object.entries(contributions)
            .map(([name, value]) => ({ name, value: value as number }))
            .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
            .slice(0, 5);
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Model Leaderboard</CardTitle>
                    <CardDescription>All trained models registered in MLflow.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Version</TableHead>
                                <TableHead>Stage</TableHead>
                                <TableHead>Accuracy</TableHead>
                                <TableHead>Created At</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {models.map((model) => (
                                <TableRow key={model.version}>
                                    <TableCell>{model.version}</TableCell>
                                    <TableCell><Badge>{model.stage}</Badge></TableCell>
                                    <TableCell>{(model.accuracy * 100).toFixed(2)}%</TableCell>
                                    <TableCell>{new Date(model.created_at).toLocaleString()}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Prediction Simulator</CardTitle>
                    <CardDescription>Test any model with a sample transaction.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-4 gap-4">
                        <Input
                            placeholder='Paste JSON transaction data here'
                            onChange={(e) => setTransactionInput(e.target.value)}
                            className="col-span-3"
                        />
                        <Select onValueChange={setSelectedModel} defaultValue="Production">
                            <SelectTrigger>
                                <SelectValue placeholder="Select model" />
                            </SelectTrigger>
                            <SelectContent>
                                {models.map(m => <SelectItem key={m.version} value={m.version}>{`Version ${m.version}`}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                    <Button onClick={handlePredict} disabled={isLoading}>{isLoading ? 'Predicting...' : 'Run Prediction'}</Button>
                    {prediction && (
                        <div className="pt-4">
                            {prediction.error ? (
                                <p className="text-red-500">{prediction.error}</p>
                            ) : (
                                <div className="grid grid-cols-2 gap-6">
                                    <div>
                                        <h3 className="font-bold">Prediction Result</h3>
                                        <p>Fraud Probability: {(prediction.fraud_probability * 100).toFixed(2)}%</p>
                                        <p>Explanation: {prediction.explanation_summary}</p>
                                    </div>
                                    <div>
                                        <h3 className="font-bold">Top 5 Feature Contributions</h3>
                                        <ResponsiveContainer width="100%" height={200}>
                                            <BarChart data={formatChartData(prediction.feature_contributions)} layout="vertical">
                                                <XAxis type="number" />
                                                <YAxis type="category" dataKey="name" width={80} />
                                                <Tooltip />
                                                <Bar dataKey="value" fill="#8884d8" />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
