"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Upload,
  Play,
  Pause,
  CheckCircle,
  AlertCircle,
  FileText,
  Shield,
  Lock,
  Database,
  Cpu,
  Wifi,
} from "lucide-react"
import { toast } from "sonner" // CHANGED: Import 'toast' directly from 'sonner'
import { uploadDataToClient, triggerLocalTraining } from "@/lib/api";

interface UploadTrainProps {
  bankId?: string
}

export function UploadTrain({ bankId }: UploadTrainProps) {
  const [file, setFile] = useState<File | null>(null)
  const [isTraining, setIsTraining] = useState(false)
  const [uploadStatus, setUploadStatus] = useState<"idle" | "uploading" | "success" | "error">("idle")
  const [trainingProgress, setTrainingProgress] = useState(0)
  // REMOVED: const { toast } = useToast() is no longer needed

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0]
    if (!selectedFile || !bankId) {
      // CHANGED: Updated toast call
      toast.error("File or Bank ID missing", {
        description: "Please select a file and ensure you are logged in as a bank node.",
      });
      return;
    }

    setFile(selectedFile);
    setUploadStatus("uploading");

    try {
      const result = await uploadDataToClient(bankId, selectedFile);
      if (result.error) {
        setUploadStatus("error");
        // CHANGED: Updated toast call
        toast.error("Upload Failed", { description: result.error });
      } else {
        setUploadStatus("success");
        // CHANGED: Updated toast call
        toast.success("Upload Successful", {
          description: `Data sent to Bank ${bankId.toUpperCase()} worker.`,
        });
      }
    } catch (error) {
      setUploadStatus("error");
      // CHANGED: Updated toast call
      toast.error("Upload Failed", {
        description: "An unexpected error occurred during upload.",
      });
    }
  }

  const handleStartTraining = async () => {
    if (!file || !bankId) {
      // CHANGED: Updated toast call
      toast.error("Cannot start training", {
        description: "Please upload transaction data first.",
      });
      return
    }

    setIsTraining(true)
    setTrainingProgress(0)
    // CHANGED: Updated toast call
    toast.info("Training command sent", {
      description: "Local model training has begun on your node.",
    });

    try {
      const result = await triggerLocalTraining(bankId);
      if (result.error) {
        setIsTraining(false);
        // CHANGED: Updated toast call
        toast.error("Training Failed", { description: result.error });
        return;
      }

      // This part remains a simulation for UI feedback
      setTrainingProgress(0);
      let progress = 0;
      const trainingInterval = setInterval(() => {
        progress += 10;
        setTrainingProgress(progress);
        
        if (progress >= 100) {
          clearInterval(trainingInterval);
          setIsTraining(false);
          // CHANGED: Updated toast call
          toast.success("Training Completed", {
            description: "Your node has finished its local training round.",
          });
        }
      }, 300);
    } catch (error) {
      setIsTraining(false);
      // CHANGED: Updated toast call
      toast.error("Training Failed", {
        description: "An unexpected error occurred while triggering training.",
      });
    }
  }

  // ... The rest of your JSX remains exactly the same ...
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Private Local Training</h1>
        <p className="text-muted-foreground mt-1">
          Upload and train on your private transaction data for Bank {bankId?.toUpperCase()} - data never leaves this node
        </p>
      </div>

      <Alert className="border-green-200 bg-green-50 dark:bg-green-950">
        <Shield className="h-4 w-4 text-green-600" />
        <AlertDescription className="text-green-800 dark:text-green-200">
          <strong>🔒 Maximum Privacy:</strong> Your raw transaction data is encrypted and never leaves this node. Only
          encrypted gradient updates are shared with the global aggregator.
          <br />
          <span className="text-xs mt-1 block">✅ GDPR Compliant • ✅ DPDP Ready • ✅ Zero Data Leakage</span>
        </AlertDescription>
      </Alert>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-blue-600" />
              Data Upload
            </CardTitle>
            <CardDescription>Upload your private transaction dataset for local model training</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="file-upload" className="text-sm font-medium">
                Transaction Data (CSV)
              </Label>
              <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center hover:border-muted-foreground/50 transition-colors">
                <Input
                  id="file-upload"
                  type="file"
                  accept=".csv"
                  onChange={handleFileUpload}
                  disabled={uploadStatus === "uploading"}
                  className="hidden"
                />
                <label htmlFor="file-upload" className="cursor-pointer">
                  <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-sm font-medium">Click to upload or drag and drop</p>
                  <p className="text-xs text-muted-foreground mt-1">CSV files only</p>
                </label>
              </div>
            </div>

            {uploadStatus === "uploading" && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                  Sending data to local node...
                </div>
              </div>
            )}

            {uploadStatus === "success" && file && (
              <div className="space-y-3">
                <Alert className="border-green-200 bg-green-50 dark:bg-green-950">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-800 dark:text-green-200">
                    <strong>{file.name}</strong> received by local node!
                  </AlertDescription>
                </Alert>
              </div>
            )}

            {uploadStatus === "error" && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>Upload failed. Please check the console and try again.</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Cpu className="h-5 w-5 text-orange-600" />
              Training Controls
            </CardTitle>
            <CardDescription>
              Start local training and contribute to the global model.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={handleStartTraining}
              disabled={isTraining || uploadStatus !== 'success'}
              className="w-full flex items-center gap-2"
              size="lg"
            >
              <Play className="h-4 w-4" />
              Start Local Training
            </Button>

            {isTraining && (
              <div className="space-y-3 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
                <div className="flex items-center gap-2 text-sm font-medium text-blue-700 dark:text-blue-300">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                  Training local model...
                </div>
                <Progress value={trainingProgress} className="w-full" />
                <div className="text-xs text-blue-600 dark:text-blue-400">
                  🔒 Your data remains private during this process.
                </div>
              </div>
            )}

            {!isTraining && trainingProgress === 100 && (
              <Alert className="border-green-200 bg-green-50 dark:bg-green-950">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800 dark:text-green-200">
                  <strong>Training completed successfully!</strong>
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}