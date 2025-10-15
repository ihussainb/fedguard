# FedRisk Guardian

A stateful, command-driven Horizontal Federated Learning (HFL) system for financial fraud detection that demonstrates privacy-preserving collaborative machine learning across multiple banking institutions.

## 🏗️ Architecture Overview

FedRisk Guardian implements a **central server + multiple client workers** architecture where:

- **Central Server** (`server.py`): Orchestrates the entire federated learning process, manages state, and provides the web API
- **Client Workers** (`client.py`): Simple, obedient workers that perform local training when commanded
- **Web UI**: React/Next.js frontend for interactive control and monitoring

### Key Features

- **Stateful & Command-Driven**: All federated learning operations are triggered step-by-step through user interactions
- **Real-time Monitoring**: Live status updates for all banks and training progress
- **Privacy-Preserving**: Raw data never leaves the bank premises - only model weights are shared
- **Interactive Control**: Upload data, trigger training, and perform aggregation on demand
- **Comprehensive Logging**: Detailed activity logs for debugging and analysis

## 📋 System Requirements

### Prerequisites

- **Docker Desktop** (version 4.0 or higher)
- **Node.js** (version 16 or higher) - For local development only
- **6 GB RAM minimum** (8 GB recommended)

## 🚀 Quick Start Guide

### Launch the Entire Application

```bash
docker compose up --build
```

This single command will:
1. Build all backend services (Central Server, 3 Client Workers)
2. Build the frontend UI
3. Start all containers with proper networking
4. Expose the application on the correct ports

### Access the Application

Once all containers are running:
- **Frontend UI**: `http://localhost:3000`
- **Central Server API**: `http://localhost:5000`
- **Bank A Client**: `http://localhost:8081` (Container: client-a)
- **Bank B Client**: `http://localhost:8082` (Container: client-b) 
- **Bank C Client**: `http://localhost:8083` (Container: client-c)

## 📊 Data Preparation

### Data Format Requirements

Your CSV files should contain:
- **Features**: Multiple columns with transaction data
- **Target Column**: `Class` (0 = legitimate, 1 = fraud)
- **Amount Column**: `Amount` (will be automatically scaled)

### Placing Your Data

1. Create CSV files with the required format
2. Use the web UI to upload each file to the appropriate bank

## 🎯 Complete Demonstration Flow

### Step 1: System Initialization

1. Run `docker compose up --build` to start all services
2. Wait for all containers to show startup messages
3. Open `http://localhost:3000` in your browser

### Step 2: Data Upload

1. **Upload to Bank A**: 
   - Select Bank A from the dropdown
   - Choose your CSV file
   - Click "Upload Data"
2. **Upload to Bank B**: Repeat with Bank B's data
3. **Upload to Bank C**: Repeat with Bank C's data

### Step 3: Local Training

1. **Train Bank A**:
   - Select Bank A
   - Click "Start Local Training"
   - Wait for completion (check metrics)
2. **Train Bank B**: Repeat the process
3. **Train Bank C**: Repeat the process

### Step 4: Global Aggregation

1. **Verify All Banks Trained**: Ensure all banks show "Trained" status
2. **Perform Aggregation**:
   - Click "Perform Global Aggregation"
   - Wait for FedAvg to complete
   - Review global model metrics

### Step 5: Next Round (Optional)

1. **Reset Training Status**: Banks are automatically reset after aggregation
2. **Repeat Steps 3-4**: Perform another round of training and aggregation
3. **Compare Results**: Check improvement across rounds

## 🔧 API Endpoints

### Central Server (Port 5000)

#### System Status
- `GET /api/status` - Get complete system status

#### Data Management
- `POST /api/upload-data/<bank_id>` - Upload data to specific bank

#### Training Control
- `POST /api/trigger-local-training/<bank_id>` - Start local training
- `POST /api/trigger-global-aggregation` - Perform FedAvg aggregation

### Client Workers (Ports 8081-8083)

#### Client Management
- `GET /` - Health check and status

#### Data & Training
- `POST /receive-data` - Accept data from server
- `POST /train` - Perform local training

## 📁 Project Structure

```
FedRisk Guardian/
├── backend/                    # Python backend services
│   ├── server.py              # Central orchestration server
│   ├── client.py              # Client worker script
│   ├── model.py               # ML model definition
│   ├── utils.py               # Data processing utilities
│   └── requirements.txt       # Python dependencies
├── frontend/                  # React/Next.js web application
│   ├── src/                   # Source code
│   ├── package.json           # Node.js dependencies
│   └── ...                    # Other frontend files
├── data/                      # Data storage directory (empty)
├── docker-compose.yml        # Docker Compose configuration
└── README.md                 # This documentation
```

## 🔒 Security & Privacy

### Privacy Guarantees

- **Raw Data Isolation**: Sensitive transaction data never leaves bank premises
- **Weight-Only Sharing**: Only model parameters (weights) are shared
- **Secure Communication**: All API communications use CORS protection
- **No Data Persistence**: Central server never stores raw training data

### Best Practices

- Use HTTPS in production environments
- Implement proper authentication for real deployments
- Regularly update dependencies for security patches
- Monitor system logs for unusual activity

## 📈 Advanced Features

### Custom Model Architectures

Modify `backend/model.py` to implement:
- Different neural network architectures
- Alternative ML algorithms
- Custom loss functions
- Model interpretability features

### Advanced Aggregation Strategies

Extend `backend/server.py` to implement:
- Weighted FedAvg (based on data sizes)
- FedProx algorithm
- Secure aggregation protocols
- Differential privacy

## 🤝 Contributing

### Development Setup

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly with the demo flow
5. Submit a pull request

### Code Style

- Python: Follow PEP 8 guidelines
- JavaScript/TypeScript: Use ESLint configuration
- Add comprehensive comments
- Include error handling

## 📄 License

This project is provided for educational and research purposes. Please ensure compliance with data protection regulations when using real financial data.

## 🆘 Support

For issues and questions:
1. Check the troubleshooting section above
2. Review the API documentation
3. Examine console logs for error messages
4. Verify all services are running properly

---

**Happy Federated Learning! 🚀**