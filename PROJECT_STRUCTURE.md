# FedRisk Guardian - Clean Project Structure

## 📁 **Final Project Structure**

```
FedRisk Guardian/
├── 📄 Configuration Files
│   ├── package.json              # Node.js dependencies and scripts
│   ├── tsconfig.json            # TypeScript configuration
│   ├── next.config.ts           # Next.js configuration
│   ├── tailwind.config.ts       # Tailwind CSS configuration
│   ├── components.json          # shadcn/ui configuration
│   ├── eslint.config.mjs        # ESLint configuration
│   ├── postcss.config.mjs       # PostCSS configuration
│   └── server.ts                # Custom Next.js server with Socket.IO
│
├── 📂 Frontend (Next.js)
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx       # Root layout component
│   │   │   ├── page.tsx         # Main dashboard page
│   │   │   ├── globals.css      # Global styles
│   │   │   ├── favicon.ico      # Site favicon
│   │   │   └── api/
│   │   │       └── health/
│   │   │           └── route.ts # Health check API
│   │   ├── components/
│   │   │   ├── ui/              # shadcn/ui components (essential only)
│   │   │   │   ├── alert.tsx
│   │   │   │   ├── alert-dialog.tsx
│   │   │   │   ├── badge.tsx
│   │   │   │   ├── button.tsx
│   │   │   │   ├── card.tsx
│   │   │   │   ├── checkbox.tsx
│   │   │   │   ├── dialog.tsx
│   │   │   │   ├── dropdown-menu.tsx
│   │   │   │   ├── input.tsx
│   │   │   │   ├── label.tsx
│   │   │   │   ├── progress.tsx
│   │   │   │   ├── table.tsx
│   │   │   │   ├── toast.tsx
│   │   │   │   ├── toaster.tsx
│   │   │   │   └── accordion.tsx
│   │   │   ├── admin-dashboard.tsx      # Admin control panel
│   │   │   ├── data-upload.tsx          # Data upload interface
│   │   │   ├── login-screen.tsx         # Authentication
│   │   │   ├── logs-view.tsx            # System logs viewer
│   │   │   ├── main-layout.tsx          # Main application layout
│   │   │   ├── model-performance.tsx    # Model performance metrics
│   │   │   ├── node-dashboard.tsx       # Node status dashboard
│   │   │   ├── real-time-monitoring.tsx # Real-time training monitor
│   │   │   ├── real-time-predictions.tsx # Prediction interface
│   │   │   ├── settings-page.tsx        # System settings
│   │   │   ├── theme-provider.tsx       # Theme management
│   │   │   └── upload-train.tsx         # Upload & training interface
│   │   ├── hooks/
│   │   │   ├── use-mobile.ts           # Mobile detection hook
│   │   │   └── use-toast.ts            # Toast notification hook
│   │   └── lib/
│   │       ├── api.ts                  # API client functions
│   │       ├── socket.ts               # Socket.IO client
│   │       └── utils.ts                # Utility functions
│   └── public/
│       ├── logo.svg                    # Application logo
│       └── placeholder.jpg             # Placeholder image
│
├── 📂 Backend (Flask - FedRisk Guardian)
│   └── backend/
│       ├── server.py                   # Flask server (port 5000)
│       ├── client.py                   # Flask client (port 8081/8082/8083)
│       ├── model.py                    # ML model definitions
│       ├── utils.py                    # Utility functions
│       └── requirements.txt            # Python dependencies
│
├── 📂 Data
│   └── data/
│       ├── bank_a_data.csv            # Bank A sample data
│       ├── bank_b_data.csv            # Bank B sample data
│       └── bank_c_data.csv            # Bank C sample data
│
└── 📄 Documentation
    └── README.md                       # Project documentation
```

## 🚀 **Key Features**

### ✅ **What's Included**
- **Complete Next.js Frontend**: Modern React interface with TypeScript
- **Flask Backend**: FedRisk Guardian server and client implementation
- **Essential UI Components**: Only necessary shadcn/ui components
- **Real-time Communication**: Socket.IO integration
- **Sample Data**: CSV files for three banks
- **Responsive Design**: Mobile-friendly interface

### ❌ **What's Removed**
- Duplicate project files and directories
- Unused UI components (40+ unnecessary components)
- Multiple backend implementations (kept only Flask)
- Cache files and temporary directories
- Excessive documentation and test files
- Virtual environments and Docker files
- Placeholder images and assets

## 🎯 **Project Statistics**

### **Before Cleanup**
- ~200+ files and directories
- Multiple duplicate projects
- 50+ unused UI components
- Several backend implementations

### **After Cleanup**
- ~75 essential files
- Single unified project structure
- 15 essential UI components
- Clean Flask backend

## 🔧 **Usage**

### **Start Frontend**
```bash
npm run dev
# Frontend runs on http://localhost:3000
```

### **Start Backend**
```bash
cd backend
pip install -r requirements.txt
python server.py
# Server runs on http://localhost:5000
```

### **Start Clients**
```bash
python client.py --port 8081  # Bank A
python client.py --port 8082  # Bank B  
python client.py --port 8083  # Bank C
```

## 📊 **Architecture**

- **Frontend**: Next.js 15 + TypeScript + Tailwind CSS + shadcn/ui
- **Backend**: Flask + TensorFlow/Keras + NumPy + Pandas
- **Communication**: REST API + Socket.IO
- **Data Storage**: CSV files (no database required)
- **Federal Learning**: FedAvg algorithm implementation

This clean structure ensures easy maintenance, fast development, and clear separation of concerns while keeping only the essential files needed for the FedRisk Guardian project.