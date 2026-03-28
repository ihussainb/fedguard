// frontend/src/lib/api.ts

// Define the types that represent the data structure from the backend
interface BankStatus {
  name: string;
  status: string;
  has_data: boolean;
  is_trained: boolean;
  local_metrics: {
    accuracy?: number;
    loss?: number;
  };
  weights_path: string | null;
  api_url: string;
}

interface GlobalModelStatus {
  status: string;
  round: number;
  accuracy: number;
  history: Array<{
    round: number;
    accuracy: number;
  }>;
}

interface SystemState {
  banks: {
    [key: string]: BankStatus;
  };
  global_model: GlobalModelStatus;
  is_aggregating: boolean;
}

const SERVER_API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://global-server:5000/api";

// This is the main function that gets all the data
export const getSystemStatus = async (): Promise<SystemState> => {
  try {
    console.log('[API] Fetching system status...');
    const response = await fetch(`${SERVER_API_BASE_URL}/status`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    console.log('[API] Received system status:', data);

    // Validate the response structure
    if (!data || typeof data !== 'object') {
      console.error('[API] Invalid response format - not an object:', data);
      throw new Error('Invalid response format');
    }
    if (!data.banks || !data.global_model) {
      console.error('[API] Missing required fields in response:', data);
      throw new Error('Missing required fields in response');
    }

    return data;
  } catch (error) {
    console.error('[API] Failed to fetch system status:', error);
    // Return a default offline state
    return {
      banks: {},
      global_model: { status: "offline", round: 0, accuracy: 0, history: [] },
      is_aggregating: false,
    };
  }
};

// --- NEW FUNCTION TO FIX THE ERROR ---
export const getGlobalMetrics = async () => {
  try {
    // This function can just call getSystemStatus and return the relevant part
    const status = await getSystemStatus();
    return status.global_model; 
  } catch (error) {
    console.error("Failed to fetch global metrics:", error);
    return { history: [], accuracy: 0, round: 0 };
  }
};

export const triggerGlobalAggregation = async () => {
  try {
    const response = await fetch(`${SERVER_API_BASE_URL}/trigger-global-aggregation`, {
      method: 'POST',
    });
    return await response.json();
  } catch (error) {
    console.error("Failed to trigger global aggregation:", error);
    return { error: "Could not connect to the server." };
  }
};

// --- API Functions for the Local Clients (Bank Nodes) ---

export const uploadDataToClient = async (bankId: string, file: File) => {
  const formData = new FormData();
  formData.append('file', file);

  try {
    // Note: This call goes to the CENTRAL server, which then forwards it.
    const response = await fetch(`${SERVER_API_BASE_URL}/upload-data/${bankId}`, {
      method: 'POST',
      body: formData,
    });
    return await response.json();
  } catch (error) {
    console.error(`Failed to upload data for bank ${bankId}:`, error);
    return { error: "Could not connect to the server to forward data." };
  }
};

// Wrapper for the uploadData function with the expected signature for the UI
export const uploadData = async (file: File, bankId: string) => {
  return await uploadDataToClient(bankId, file);
};

export const triggerLocalTraining = async (bankId: string) => {
  try {
    // This command also goes to the CENTRAL server, which relays it.
    const response = await fetch(`${SERVER_API_BASE_URL}/trigger-local-training/${bankId}`, {
      method: 'POST',
    });
    return await response.json();
  } catch (error) {
    console.error(`Failed to trigger local training for bank ${bankId}:`, error);
    return { error: "Could not connect to the server to send command." };
  }
};

// Placeholder download function - to be implemented when backend supports it
export const downloadGlobalModel = async (): Promise<Blob> => {
  try {
    // This is a placeholder - you might want to implement actual download endpoint
    const response = await fetch(`${SERVER_API_BASE_URL}/download-model`, {
      method: 'GET',
    });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.blob();
  } catch (error) {
    console.error("Failed to download global model:", error);
    // Return a dummy blob for now
    return new Blob([JSON.stringify({ dummy: true }, null, 2)], { 
      type: 'application/json' 
    });
  }
};

export const getSystemLogs = async (): Promise<string[]> => {
  try {
    const response = await fetch(`${SERVER_API_BASE_URL}/logs`);
    if (!response.ok) return [];
    return await response.json();
  } catch (error) {
    console.error('[API] Failed to fetch system logs:', error);
    return [];
  }
};

export const getAvailableModels = async () => {
  try {
    // Corrected to use the new endpoint on our existing server
    const response = await fetch(`${SERVER_API_BASE_URL}/mlflow/runs`);
    if (!response.ok) {
      // Throw an error to be caught by the catch block
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();

    // The dashboard component expects a specific data format.
    // We need to transform the data from our API to match what the component needs.
    return data.map((run: any) => ({
      version: run.round || 'N/A', // Use round as version
      stage: 'Production', // Hardcode for now
      accuracy: run.accuracy || 0,
      created_at: new Date(run.start_time).getTime() || 0,
    }));

  } catch (error) {
    console.error('[API] Failed to fetch available models from /api/mlflow/runs:', error);
    return []; // Return an empty array on error so the UI doesn't crash
  }
};

export const getDynamicPrediction = async (transaction: any, model_version: string) => {
    try {
        const response = await fetch(`/pred-api/predict/dynamic`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ transaction, model_version }),
        });
        return await response.json();
    } catch (error) {
        console.error('[API] Failed to get dynamic prediction:', error);
        return { error: "Could not connect to the server." };
    }
};

// --- API Service Object for use in components ---
export const apiService = {
  uploadData,
  
  // Add other methods as needed
  triggerTraining: triggerLocalTraining,
  
  getSystemStatus,
  
  triggerGlobalAggregation,
  
  getGlobalMetrics,  // Add the new function to the service object

  getAvailableModels, // For admin dashboard

  getDynamicPrediction, // For admin dashboard
  
  downloadGlobalModel  // Add download function to service object
};

// Type for upload response
export type DataUploadResponse = {
  message: string;
  error?: string;
};