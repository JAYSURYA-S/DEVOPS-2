import sqlite3
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Connect to database and create logs table
with sqlite3.connect("logs.db") as conn:
    conn.execute("""
        CREATE TABLE IF NOT EXISTS logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            text TEXT,
            problem TEXT,
            severity TEXT,
            solution TEXT
        )
    """)

class LogRequest(BaseModel):
    log_text: str

@app.post("/api/analyze")
def analyze(req: LogRequest):
    t = req.log_text.lower()
    
    # Basic matching logic
    if "out of memory" in t or "oom" in t:
        p, s, sl = "Memory Issue", "Critical", "Add RAM or optimize memory."
    elif "connection refused" in t or "502" in t or "503" in t:
        p, s, sl = "Server Down", "Critical", "Restart server and check connection."
    elif "address already in use" in t or "eaddrinuse" in t:
        p, s, sl = "Port Conflict", "High", "Stop program using this port."
    elif "docker" in t or "container" in t:
        p, s, sl = "Docker Error", "High", "Restart Docker app."
    elif "build failed" in t or "exit code 1" in t:
        p, s, sl = "Build Failed", "Medium", "Fix code issues and rebuild."
    else:
        p, s, sl = "No Error Found", "Low", "No issue in log."

    # Save details into SQLite
    with sqlite3.connect("logs.db") as conn:
        conn.execute("INSERT INTO logs (text, problem, severity, solution) VALUES (?, ?, ?, ?)", (req.log_text, p, s, sl))
    
    return {"problem": p, "severity": s, "solution": sl}

@app.get("/api/history")
def history():
    with sqlite3.connect("logs.db") as conn:
        rows = conn.execute("SELECT id, text, problem, severity, solution FROM logs ORDER BY id DESC").fetchall()
    return [{"id": r[0], "log_text": r[1], "problem": r[2], "severity": r[3], "solution": r[4]} for r in rows]

@app.get("/api/stats")
def stats():
    with sqlite3.connect("logs.db") as conn:
        total = conn.execute("SELECT COUNT(*) FROM logs").fetchone()[0]
        critical = conn.execute("SELECT COUNT(*) FROM logs WHERE severity='Critical'").fetchone()[0]
        success = conn.execute("SELECT COUNT(*) FROM logs WHERE problem='No Error Found'").fetchone()[0]
    return {"total_checks": total, "critical_errors": critical, "successful_checks": success}
