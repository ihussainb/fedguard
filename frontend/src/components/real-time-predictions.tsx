import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Play, Pause, Wifi, WifiOff } from 'lucide-react';

const WEBSOCKET_URL = 'ws://localhost:8000/ws/transactions';

interface TransactionData {
    Time: number;
    Amount: number;
    [key: string]: any;
}

interface Prediction {
    fraud_probability: number;
    is_fraud: boolean;
    explanation_summary: string;
}

interface TransactionMessage {
    transaction: TransactionData;
    prediction: Prediction;
}

export function RealTimePredictions() {
    const [transactions, setTransactions] = useState<TransactionMessage[]>([]);
    const [isConnected, setIsConnected] = useState(false);
    const [isStreaming, setIsStreaming] = useState(true);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);

    useEffect(() => {
        const ws = new WebSocket(WEBSOCKET_URL);

        ws.onopen = () => {
            console.log('WebSocket connected');
            setIsConnected(true);
            setStatusMessage(null); // Clear status on new connection
        };

        ws.onmessage = (event) => {
            if (!isStreaming) return;

            try {
                const message = JSON.parse(event.data);
                if (message.status === 'waiting') {
                    setStatusMessage(message.message);
                    setTransactions([]); // Clear transactions when waiting
                } else {
                    setStatusMessage(null); // Clear waiting message on first transaction
                    setTransactions(prev => [message, ...prev.slice(0, 29)]);
                }
            } catch (error) {
                console.error('Failed to parse WebSocket message:', error);
            }
        };

        ws.onclose = () => {
            console.log('WebSocket disconnected');
            setIsConnected(false);
        };

        ws.onerror = (error) => {
            console.error('WebSocket error:', error);
            setIsConnected(false);
        };

        return () => {
            ws.close();
        };
    }, [isStreaming]);

    const getRiskColor = (score: number) => {
        if (score > 0.7) return 'bg-red-500';
        if (score > 0.4) return 'bg-yellow-500';
        return 'bg-green-500';
    };

    return (
        <Card className="w-full h-full flex flex-col">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="text-2xl">Real-Time Predictions</CardTitle>
                        <p className="text-muted-foreground">Live fraud detection stream from the global federated model.</p>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className={`flex items-center gap-2 text-sm ${isConnected ? 'text-green-600' : 'text-red-600'}`}>
                            {isConnected ? <Wifi size={16} /> : <WifiOff size={16} />}
                            <span>{isConnected ? 'Connected' : 'Disconnected'}</span>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => setIsStreaming(!isStreaming)}>
                            {isStreaming ? <Pause size={16} className="mr-2" /> : <Play size={16} className="mr-2" />}
                            {isStreaming ? 'Pause Stream' : 'Resume Stream'}
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="flex-grow overflow-hidden">
                <h3 className="text-lg font-medium mb-2">Live Transaction Stream</h3>
                <ScrollArea className="h-[60vh] w-full rounded-md border p-4">
                    {statusMessage ? (
                        <div className="flex items-center justify-center h-full">
                            <p className="text-muted-foreground text-lg">{statusMessage}</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {transactions.map((item, index) => (
                                <div key={index} className={`p-4 rounded-lg border-l-4 ${item.prediction.is_fraud ? 'border-red-500 bg-red-500/10' : 'border-green-500 bg-green-500/10'}`}>
                                    <div className="flex items-center justify-between mb-2">
                                        <Badge variant={item.prediction.is_fraud ? 'destructive' : 'default'}>
                                            {item.prediction.is_fraud ? 'Fraudulent' : 'Normal'}
                                        </Badge>
                                        <span className="text-xs text-muted-foreground">TIME: {item.transaction.Time.toFixed(2)}</span>
                                    </div>
                                    <div className="flex items-center justify-between mb-3">
                                        <p className="text-xl font-bold">${item.transaction.Amount.toFixed(2)}</p>
                                        <div className="flex items-center w-1/3">
                                            <span className="text-sm font-semibold mr-2">Risk: {(item.prediction.fraud_probability * 100).toFixed(1)}%</span>
                                            <Progress value={item.prediction.fraud_probability * 100} className={`h-2 ${getRiskColor(item.prediction.fraud_probability)}`} />
                                        </div>
                                    </div>
                                    <p className="text-sm text-muted-foreground italic">{item.prediction.explanation_summary}</p>
                                </div>
                            ))}
                        </div>
                    )}
                </ScrollArea>
            </CardContent>
        </Card>
    );
}
