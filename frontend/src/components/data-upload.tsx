"use client"

import { useState, useCallback } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { 
  Upload, 
  FileText, 
  CheckCircle, 
  AlertCircle, 
  XCircle,
  Database,
  Shield,
  Clock,
  BarChart3,
  Trash2,
  Eye
} from "lucide-react"
import { apiService, type DataUploadResponse } from "@/lib/api"
import { toast } from "sonner"

interface DataFile {
  id: string
  name: string
  size: number
  uploadTime: string
  status: 'uploading' | 'success' | 'error'
  rows?: number
  columns?: number
  fraudCases?: number
  error?: string
}

interface DataUploadProps {
  nodeId?: string
  clientPort?: number
}

export function DataUpload({ nodeId, clientPort = 8081 }: DataUploadProps) {
  const [files, setFiles] = useState<DataFile[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<{ [key: string]: number }>({})
  const [isUploading, setIsUploading] = useState(false)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    
    const droppedFiles = Array.from(e.dataTransfer.files)
    handleFiles(droppedFiles)
  }, [])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || [])
    handleFiles(selectedFiles)
  }, [])

  const handleFiles = async (fileList: File[]) => {
    const csvFiles = fileList.filter(file => file.name.toLowerCase().endsWith('.csv'))
    
    if (csvFiles.length === 0) {
      toast.error('Please select CSV files only')
      return
    }

    setIsUploading(true)

    for (const file of csvFiles) {
      const fileId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      
      // Add file to list with uploading status
      const newFile: DataFile = {
        id: fileId,
        name: file.name,
        size: file.size,
        uploadTime: new Date().toISOString(),
        status: 'uploading'
      }
      
      setFiles(prev => [...prev, newFile])
      
      try {
        // Simulate upload progress
        await simulateUploadProgress(fileId)
        
        // Upload to backend
        const bankId = nodeId || 'a' // Default to bank A if no nodeId provided
        const response = await apiService.uploadData(file, bankId)
        
        // Analyze file (mock analysis for demo)
        const analysis = await analyzeFile(file)
        
        // Update file with success status and analysis
        setFiles(prev => prev.map(f => 
          f.id === fileId 
            ? { 
                ...f, 
                status: 'success', 
                rows: analysis.rows,
                columns: analysis.columns,
                fraudCases: analysis.fraudCases
              }
            : f
        ))
        
        toast.success(`File ${file.name} uploaded successfully`)
        
      } catch (error) {
        console.error('Upload failed:', error)
        
        // Update file with error status
        setFiles(prev => prev.map(f => 
          f.id === fileId 
            ? { 
                ...f, 
                status: 'error', 
                error: error instanceof Error ? error.message : 'Upload failed'
              }
            : f
        ))
        
        toast.error(`Failed to upload ${file.name}`)
      }
    }
    
    setIsUploading(false)
  }

  const simulateUploadProgress = (fileId: string): Promise<void> => {
    return new Promise((resolve) => {
      let progress = 0
      const interval = setInterval(() => {
        progress += Math.random() * 30
        if (progress >= 100) {
          progress = 100
          clearInterval(interval)
          resolve()
        }
        setUploadProgress(prev => ({ ...prev, [fileId]: progress }))
      }, 200)
    })
  }

  const analyzeFile = async (file: File): Promise<{
    rows: number
    columns: number
    fraudCases: number
  }> => {
    // Mock file analysis - in real implementation, this would parse the CSV
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          rows: Math.floor(Math.random() * 10000) + 1000,
          columns: 30,
          fraudCases: Math.floor(Math.random() * 50) + 10
        })
      }, 1000)
    })
  }

  const removeFile = (fileId: string) => {
    setFiles(prev => prev.filter(f => f.id !== fileId))
    setUploadProgress(prev => {
      const newProgress = { ...prev }
      delete newProgress[fileId]
      return newProgress
    })
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const getStatusIcon = (status: DataFile['status']) => {
    switch (status) {
      case 'uploading':
        return <Clock className="h-4 w-4 text-blue-500 animate-spin" />
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />
    }
  }

  const getStatusBadge = (status: DataFile['status']) => {
    switch (status) {
      case 'uploading':
        return <Badge variant="secondary">Uploading</Badge>
      case 'success':
        return <Badge variant="default">Ready</Badge>
      case 'error':
        return <Badge variant="destructive">Failed</Badge>
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Data Management</h1>
          <p className="text-muted-foreground mt-1">
            Upload and manage your local training data for federated learning
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
          <Shield className="h-4 w-4 text-blue-600" />
          <span className="text-sm font-medium text-blue-700 dark:text-blue-300">Data Privacy Protected</span>
        </div>
      </div>

      {/* Upload Area */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-blue-600" />
            Upload Training Data
          </CardTitle>
          <CardDescription>
            Upload CSV files containing transaction data for fraud detection training
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              isDragging 
                ? 'border-blue-500 bg-blue-50 dark:bg-blue-950' 
                : 'border-gray-300 hover:border-gray-400'
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <Upload className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p className="text-lg font-medium mb-2">
              {isDragging ? 'Drop files here' : 'Drag and drop CSV files here'}
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              or click to select files from your computer
            </p>
            <input
              type="file"
              multiple
              accept=".csv"
              onChange={handleFileSelect}
              className="hidden"
              id="file-upload"
              disabled={isUploading}
            />
            <Button 
              asChild 
              disabled={isUploading}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <label htmlFor="file-upload" className="cursor-pointer">
                <Upload className="h-4 w-4 mr-2" />
                Select CSV Files
              </label>
            </Button>
          </div>

          {/* Upload Progress */}
          {Object.keys(uploadProgress).length > 0 && (
            <div className="mt-6 space-y-3">
              <h3 className="text-sm font-medium">Upload Progress</h3>
              {Object.entries(uploadProgress).map(([fileId, progress]) => {
                const file = files.find(f => f.id === fileId)
                return (
                  <div key={fileId} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span>{file?.name}</span>
                      <span>{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Data Requirements */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-green-600" />
            Data Requirements
          </CardTitle>
          <CardDescription>
            Required format for training data files
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <h4 className="font-medium text-sm">Required Columns</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Time (transaction timestamp)</li>
                <li>• Amount (transaction amount)</li>
                <li>• V1-V28 (PCA features)</li>
                <li>• Class (0=Normal, 1=Fraud)</li>
              </ul>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium text-sm">File Specifications</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Format: CSV (Comma-separated)</li>
                <li>• Encoding: UTF-8</li>
                <li>• Size: Maximum 100MB</li>
                <li>• Rows: Minimum 1,000 records</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Uploaded Files */}
      {files.length > 0 && (
        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5 text-purple-600" />
              Uploaded Files
            </CardTitle>
            <CardDescription>
              Manage your uploaded training datasets
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="w-full">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>File Name</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>Rows</TableHead>
                    <TableHead>Fraud Cases</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {files.map((file) => (
                    <TableRow key={file.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          {file.name}
                        </div>
                      </TableCell>
                      <TableCell>{formatFileSize(file.size)}</TableCell>
                      <TableCell>
                        {file.rows ? file.rows.toLocaleString() : '-'}
                      </TableCell>
                      <TableCell>
                        {file.fraudCases !== undefined ? (
                          <span className="text-red-600 font-medium">
                            {file.fraudCases}
                          </span>
                        ) : '-'}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getStatusIcon(file.status)}
                          {getStatusBadge(file.status)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {file.status === 'success' && (
                            <Button variant="outline" size="sm">
                              <Eye className="h-4 w-4 mr-1" />
                              Preview
                            </Button>
                          )}
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => removeFile(file.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {/* Privacy Notice */}
      <Alert>
        <Shield className="h-4 w-4" />
        <AlertDescription>
          <strong>Privacy Guarantee:</strong> Your data never leaves this system. Only model 
          parameters (gradients) are shared with the central server for federated learning. 
          Raw transaction data remains private and secure on your local node.
        </AlertDescription>
      </Alert>
    </div>
  )
}