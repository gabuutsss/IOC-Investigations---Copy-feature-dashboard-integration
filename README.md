# IOC Investigations

A professional threat intelligence dashboard for analyzing Indicators of Compromise (IOCs). This tool integrates multiple security data sources to provide comprehensive risk assessments and MITRE ATT&CK mapping.

## Features

- **Multi-Source Integration**: Automatically fetch data from:
  - VirusTotal
  - AlienVault OTX
  - AbuseIPDB
- **AI-Driven Analysis**: Intelligent risk scoring and analysis.
- **MITRE ATT&CK Mapping**: Visualize threat techniques.
- **Modern Dashboard**: Responsive and intuitive React-based interface.

## Tech Stack

- **Frontend**: React, Vite, Vanilla CSS.
- **Backend**: Python (FastAPI/Flask).
- **Security**: Environment variable management for API keys.

## Getting Started

### Prerequisites

- Python 3.x
- Node.js & npm

### Installation

1. **Clone the repository**:
   ```bash
   git clone <your-repo-url>
   cd "IOC Investigations - Copy"
   ```

2. **Backend Setup**:
   ```bash
   cd backend
   pip install -r requirements.txt
   ```
   Create a `.env` file in the `backend` folder and add your API keys:
   ```env
   VT_API_KEY=your_virustotal_key
   ABUSE_API_KEY=your_abuseipdb_key
   OTX_API_KEY=your_otx_key
   ```

3. **Frontend Setup**:
   ```bash
   cd ../frontend
   npm install
   ```

### Running the App

Use the provided `start.bat` script or run manually:

**Backend**:
```bash
python main.py
```

**Frontend**:
```bash
npm run dev
```

## Security

**IMPORTANT**: Never commit your `.env` file. This repository includes a `.gitignore` that excludes environment files to keep your API keys safe.
