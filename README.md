# DevOpsGPT 🤖

A simple AI-powered DevOps Copilot mini-project designed for easy understanding and presentation during viva. It scans pasted system logs for common server, container, build, and memory errors, saves the logs to a local SQLite database, and presents a visual statistics dashboard.

---

## 📁 Project Folder Structure

```text
DEVOPSS/
├── backend/
│   ├── main.py        <-- Simple FastAPI backend + SQLite handler
│   └── logs.db        <-- Created automatically (SQLite database file)
└── frontend/
    ├── index.html     <-- Standard HTML entry point loading Tailwind CSS
    └── src/
        ├── App.jsx    <-- Main React page with paste area & stats dashboard
        ├── main.jsx   <-- React bootloader
        └── index.css  <-- CSS style rules
```

---

## ⚙️ How it Works

### 1. The Backend (`backend/main.py`)
- Configured using **FastAPI** in Python.
- Starts a local database `logs.db` automatically using Python's built-in `sqlite3` module.
- Inspects the pasted log string for simple keywords:
  - **Memory Issue (OOM)**: looks for `out of memory`, `oom`, `exit code 137`
  - **Server Down / Connection Issue**: looks for `connection refused`, `502`, `503`, `server down`
  - **Port Conflict**: looks for `port already in use`, `address already in use`, `eaddrinuse`
  - **Docker Container Error**: looks for `docker`, `container`, `daemon`
  - **Build Failure**: looks for `build failed`, `npm err`, `exit code 1`
- Logs the timestamp, input log, problem description, severity, and solutions to SQLite.
- Computes stats (total checks, critical errors, successful checks) dynamically.

### 2. The Frontend (`frontend/src/App.jsx`)
- Built with **React** and styled using **Tailwind CSS**.
- Features 3 cards tracking checks and severity metrics.
- Provides **quick-test buttons** to automatically fill the text box with simulated error logs.
- Lists audit history logs directly from SQLite database records.

---

## 🚀 How to Run the Project

### Step 1: Start the Python Backend
Navigate to the `backend/` directory and execute:
```bash
python -m uvicorn main:app --reload
```
*The server will start on http://localhost:8000. It will automatically create the `logs.db` SQLite database.*

### Step 2: Start the React Frontend
Navigate to the `frontend/` directory and execute:
```bash
npm run dev
```
*The app will start on http://localhost:5173. Open this URL in your web browser to test the analyzer!*

---

## 📸 Screenshots Description (For Project Presentation)

Here is a list of recommended screenshots to take for your project report or viva presentation:

1. **Screenshot 1: Dashboard Home View**
   - **What to capture**: The main screen showing the title "DevOpsGPT", the three top cards (Total Checks, Critical Errors, and Successful Checks) initialized to 0, and the empty "Paste DevOps Logs" textarea.
   
2. **Screenshot 2: Analyzing a Port Conflict**
   - **What to capture**: Click the "Port Conflict" preset button to automatically fill the text. Show the output after hitting "Analyze Errors", highlighting the Result card: "Port Conflict" (High Severity, amber badge) and the suggested fix box.

3. **Screenshot 3: Analyzing a Critical Memory Failure**
   - **What to capture**: Click the "Memory OOM" preset and submit. Show the red "Critical" severity badge and the corresponding RAM increase solution description.

4. **Screenshot 4: Audit History Ledger**
   - **What to capture**: The bottom right "Audit History" card populated with multiple previous test records, showing the color-coded severity labels (red, amber, green) and timestamps.

