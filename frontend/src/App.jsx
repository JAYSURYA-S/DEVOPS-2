import React, { useState, useEffect } from "react";

export default function App() {
  const [logText, setLogText] = useState("");
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState({ total_checks: 0, critical_errors: 0, successful_checks: 0 });

  const API = "http://localhost:8000/api";

  const refresh = () => {
    fetch(`${API}/stats`).then(r => r.json()).then(setStats).catch(err => console.log(err));
    fetch(`${API}/history`).then(r => r.json()).then(setHistory).catch(err => console.log(err));
  };

  useEffect(refresh, []);

  const handleAnalyze = (e) => {
    e.preventDefault();
    if (!logText.trim()) return;

    fetch(`${API}/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ log_text: logText })
    })
    .then(r => r.json())
    .then(data => {
      setResult(data);
      setLogText("");
      refresh();
    })
    .catch(err => alert("Error: Make sure the Python backend is running!"));
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 p-6 font-sans">
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold text-sky-400 text-center">DevOpsGPT 🤖</h1>

        {/* Dashboard grid */}
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="bg-slate-800 p-3 rounded border border-slate-700">
            <p className="text-xs text-slate-400">Total Checked</p>
            <p className="text-xl font-bold text-sky-400">{stats.total_checks}</p>
          </div>
          <div className="bg-slate-800 p-3 rounded border border-slate-700 text-red-400">
            <p className="text-xs text-slate-400">Critical Errors</p>
            <p className="text-xl font-bold">{stats.critical_errors}</p>
          </div>
          <div className="bg-slate-800 p-3 rounded border border-slate-700 text-emerald-400">
            <p className="text-xs text-slate-400">Successful Checks</p>
            <p className="text-xl font-bold">{stats.successful_checks}</p>
          </div>
        </div>

        {/* Quick test buttons */}
        <div className="flex gap-2 justify-center flex-wrap">
          <button onClick={() => setLogText("error: docker service is down")} className="bg-slate-800 px-3 py-1 text-xs rounded hover:bg-slate-950">Docker Error</button>
          <button onClick={() => setLogText("fatal: eaddrinuse port already used")} className="bg-slate-800 px-3 py-1 text-xs rounded hover:bg-slate-950">Port Conflict</button>
          <button onClick={() => setLogText("out of memory crash")} className="bg-slate-800 px-3 py-1 text-xs rounded hover:bg-slate-950">Memory Error</button>
          <button onClick={() => setLogText("connection refused")} className="bg-slate-800 px-3 py-1 text-xs rounded hover:bg-slate-950">Server Down</button>
        </div>

        {/* Form panel */}
        <form onSubmit={handleAnalyze} className="bg-slate-800 p-4 rounded border border-slate-700 space-y-4">
          <textarea
            value={logText}
            onChange={e => setLogText(e.target.value)}
            placeholder="Paste logs here..."
            className="w-full bg-slate-950 p-2 text-sm rounded border border-slate-700 font-mono focus:outline-none"
            rows={3}
          />
          <button type="submit" className="w-full bg-sky-500 hover:bg-sky-600 text-slate-950 font-bold py-2 rounded">
            Analyze Log
          </button>
        </form>

        {/* Result summary */}
        {result && (
          <div className="bg-slate-850 p-4 rounded border-l-4 border-sky-400 text-sm">
            <p><strong>Problem:</strong> {result.problem}</p>
            <p><strong>Severity:</strong> {result.severity}</p>
            <p className="text-sky-300 mt-1"><strong>Solution:</strong> {result.solution}</p>
          </div>
        )}

        {/* Ledger history list */}
        <div className="bg-slate-800 p-4 rounded border border-slate-700 space-y-2">
          <h3 className="text-sm font-bold">Audit History</h3>
          <div className="max-h-36 overflow-y-auto space-y-2">
            {history.length === 0 ? (
              <p className="text-xs text-slate-500 text-center">No logs audited yet.</p>
            ) : (
              history.map(h => (
                <div key={h.id} className="p-2 bg-slate-900 rounded text-xs flex justify-between gap-4">
                  <span className="truncate max-w-md">{h.log_text}</span>
                  <span className="text-sky-400 font-bold shrink-0">{h.problem}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
