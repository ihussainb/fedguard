"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { 
  Settings, 
  Shield, 
  Database, 
  Bell, 
  Users, 
  Key,
  Download,
  Upload,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  Info,
  Lock,
  Eye,
  EyeOff,
  Save,
  Trash2
} from "lucide-react"
import { toast } from "sonner"

interface SettingsPageProps {
  userRole: "admin" | "node"
}

export function SettingsPage({ userRole }: SettingsPageProps) {
  const [showApiKey, setShowApiKey] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  
  // Training settings
  const [trainingConfig, setTrainingConfig] = useState({
    numRounds: 10,
    minFitClients: 2,
    fractionFit: 1.0,
    localEpochs: 5,
    learningRate: 0.01,
    batchSize: 32
  })

  // Notification settings
  const [notifications, setNotifications] = useState({
    emailAlerts: true,
    trainingComplete: true,
    clientDisconnect: true,
    accuracyThreshold: true,
    systemErrors: true
  })

  // Security settings
  const [security, setSecurity] = useState({
    encryptionEnabled: true,
    clientAuthentication: true,
    dataValidation: true,
    auditLogging: true
  })

  const handleSaveConfig = async () => {
    setIsSaving(true)
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000))
      toast.success("Configuration saved successfully")
    } catch (error) {
      toast.error("Failed to save configuration")
    } finally {
      setIsSaving(false)
    }
  }

  const handleExportConfig = () => {
    const config = {
      training: trainingConfig,
      notifications,
      security,
      timestamp: new Date().toISOString()
    }
    
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'federated-learning-config.json'
    a.click()
    URL.revokeObjectURL(url)
    
    toast.success("Configuration exported")
  }

  const handleImportConfig = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const config = JSON.parse(e.target?.result as string)
          setTrainingConfig(config.training || trainingConfig)
          setNotifications(config.notifications || notifications)
          setSecurity(config.security || security)
          toast.success("Configuration imported successfully")
        } catch (error) {
          toast.error("Failed to import configuration")
        }
      }
      reader.readAsText(file)
    }
  }

  const handleResetConfig = () => {
    setTrainingConfig({
      numRounds: 10,
      minFitClients: 2,
      fractionFit: 1.0,
      localEpochs: 5,
      learningRate: 0.01,
      batchSize: 32
    })
    setNotifications({
      emailAlerts: true,
      trainingComplete: true,
      clientDisconnect: true,
      accuracyThreshold: true,
      systemErrors: true
    })
    setSecurity({
      encryptionEnabled: true,
      clientAuthentication: true,
      dataValidation: true,
      auditLogging: true
    })
    toast.success("Configuration reset to defaults")
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground mt-1">
            Configure system parameters and preferences
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExportConfig}>
            <Download className="h-4 w-4 mr-2" />
            Export Config
          </Button>
          <Button variant="outline" onClick={() => document.getElementById('import-config')?.click()}>
            <Upload className="h-4 w-4 mr-2" />
            Import Config
          </Button>
          <input
            id="import-config"
            type="file"
            accept=".json"
            onChange={handleImportConfig}
            className="hidden"
          />
        </div>
      </div>

      <Tabs defaultValue="training" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="training">Training</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="system">System</TabsTrigger>
        </TabsList>

        <TabsContent value="training" className="space-y-6">
          <Card className="border-0 shadow-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-blue-600" />
                Training Configuration
              </CardTitle>
              <CardDescription>
                Configure federated learning training parameters
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="numRounds">Number of Rounds</Label>
                  <Input
                    id="numRounds"
                    type="number"
                    value={trainingConfig.numRounds}
                    onChange={(e) => setTrainingConfig(prev => ({ ...prev, numRounds: parseInt(e.target.value) }))}
                    min="1"
                    max="100"
                  />
                  <p className="text-sm text-muted-foreground">Total federated learning rounds</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="minFitClients">Minimum Clients</Label>
                  <Input
                    id="minFitClients"
                    type="number"
                    value={trainingConfig.minFitClients}
                    onChange={(e) => setTrainingConfig(prev => ({ ...prev, minFitClients: parseInt(e.target.value) }))}
                    min="1"
                    max="10"
                  />
                  <p className="text-sm text-muted-foreground">Minimum clients required per round</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="localEpochs">Local Epochs</Label>
                  <Input
                    id="localEpochs"
                    type="number"
                    value={trainingConfig.localEpochs}
                    onChange={(e) => setTrainingConfig(prev => ({ ...prev, localEpochs: parseInt(e.target.value) }))}
                    min="1"
                    max="50"
                  />
                  <p className="text-sm text-muted-foreground">Epochs per client training round</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="learningRate">Learning Rate</Label>
                  <Input
                    id="learningRate"
                    type="number"
                    step="0.001"
                    value={trainingConfig.learningRate}
                    onChange={(e) => setTrainingConfig(prev => ({ ...prev, learningRate: parseFloat(e.target.value) }))}
                    min="0.001"
                    max="1"
                  />
                  <p className="text-sm text-muted-foreground">Model learning rate</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="batchSize">Batch Size</Label>
                  <Input
                    id="batchSize"
                    type="number"
                    value={trainingConfig.batchSize}
                    onChange={(e) => setTrainingConfig(prev => ({ ...prev, batchSize: parseInt(e.target.value) }))}
                    min="1"
                    max="256"
                  />
                  <p className="text-sm text-muted-foreground">Training batch size</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="fractionFit">Client Fraction</Label>
                  <Input
                    id="fractionFit"
                    type="number"
                    step="0.1"
                    value={trainingConfig.fractionFit}
                    onChange={(e) => setTrainingConfig(prev => ({ ...prev, fractionFit: parseFloat(e.target.value) }))}
                    min="0.1"
                    max="1"
                  />
                  <p className="text-sm text-muted-foreground">Fraction of clients to sample each round</p>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={handleResetConfig}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Reset to Defaults
                </Button>
                <Button onClick={handleSaveConfig} disabled={isSaving}>
                  {isSaving ? (
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Configuration
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card className="border-0 shadow-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-green-600" />
                Notification Preferences
              </CardTitle>
              <CardDescription>
                Configure system notifications and alerts
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                {Object.entries({
                  emailAlerts: 'Email Notifications',
                  trainingComplete: 'Training Completion',
                  clientDisconnect: 'Client Disconnection',
                  accuracyThreshold: 'Accuracy Threshold Alerts',
                  systemErrors: 'System Error Alerts'
                }).map(([key, label]) => (
                  <div key={key} className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-base">{label}</Label>
                      <p className="text-sm text-muted-foreground">
                        {key === 'emailAlerts' && 'Receive email notifications for important events'}
                        {key === 'trainingComplete' && 'Get notified when training rounds complete'}
                        {key === 'clientDisconnect' && 'Alert when clients disconnect from the system'}
                        {key === 'accuracyThreshold' && 'Notify when accuracy drops below threshold'}
                        {key === 'systemErrors' && 'Receive alerts for system errors and warnings'}
                      </p>
                    </div>
                    <Switch
                      checked={notifications[key as keyof typeof notifications]}
                      onCheckedChange={(checked) => 
                        setNotifications(prev => ({ ...prev, [key]: checked }))
                      }
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-4">
                <Button onClick={handleSaveConfig} disabled={isSaving}>
                  {isSaving ? (
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Preferences
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-6">
          <Card className="border-0 shadow-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-red-600" />
                Security Settings
              </CardTitle>
              <CardDescription>
                Configure security and privacy settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                {Object.entries({
                  encryptionEnabled: 'End-to-End Encryption',
                  clientAuthentication: 'Client Authentication',
                  dataValidation: 'Data Validation',
                  auditLogging: 'Audit Logging'
                }).map(([key, label]) => (
                  <div key={key} className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-base">{label}</Label>
                      <p className="text-sm text-muted-foreground">
                        {key === 'encryptionEnabled' && 'Encrypt all communication between clients and server'}
                        {key === 'clientAuthentication' && 'Require authentication for all client connections'}
                        {key === 'dataValidation' && 'Validate data integrity and format'}
                        {key === 'auditLogging' && 'Log all system events for auditing'}
                      </p>
                    </div>
                    <Switch
                      checked={security[key as keyof typeof security]}
                      onCheckedChange={(checked) => 
                        setSecurity(prev => ({ ...prev, [key]: checked }))
                      }
                    />
                  </div>
                ))}
              </div>

              <Alert>
                <Key className="h-4 w-4" />
                <AlertDescription>
                  <strong>API Key:</strong> 
                  <div className="flex items-center gap-2 mt-2">
                    <code className="bg-muted px-2 py-1 rounded text-sm">
                      {showApiKey ? 'sk-federated-1234567890abcdef' : 'sk-federated-•••••••••••••••'}
                    </code>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowApiKey(!showApiKey)}
                    >
                      {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </AlertDescription>
              </Alert>

              <div className="flex justify-end pt-4">
                <Button onClick={handleSaveConfig} disabled={isSaving}>
                  {isSaving ? (
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Security Settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="system" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-5 w-5 text-purple-600" />
                  System Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Version</span>
                  <Badge variant="outline">v1.4.0</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Framework</span>
                  <span className="text-sm text-muted-foreground">Flower + TensorFlow</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Deployment</span>
                  <Badge variant="default">Production</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Last Updated</span>
                  <span className="text-sm text-muted-foreground">2 hours ago</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-600" />
                  Connected Clients
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Bank A</span>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-sm text-muted-foreground">Connected</span>
                  </div>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Bank B</span>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-sm text-muted-foreground">Connected</span>
                  </div>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Bank C</span>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                    <span className="text-sm text-muted-foreground">Idle</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-0 shadow-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Info className="h-5 w-5 text-orange-600" />
                System Health
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="text-center p-4 border rounded-lg">
                  <CheckCircle className="h-8 w-8 text-green-500 mx-auto mb-2" />
                  <p className="font-medium">Server Status</p>
                  <p className="text-sm text-muted-foreground">Operational</p>
                </div>
                <div className="text-center p-4 border rounded-lg">
                  <CheckCircle className="h-8 w-8 text-green-500 mx-auto mb-2" />
                  <p className="font-medium">Database</p>
                  <p className="text-sm text-muted-foreground">Connected</p>
                </div>
                <div className="text-center p-4 border rounded-lg">
                  <AlertTriangle className="h-8 w-8 text-yellow-500 mx-auto mb-2" />
                  <p className="font-medium">Storage</p>
                  <p className="text-sm text-muted-foreground">78% Used</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}