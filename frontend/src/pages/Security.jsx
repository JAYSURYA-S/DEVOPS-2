import React, { useEffect, useState } from "react";
import { ShieldAlert, ShieldCheck, RefreshCw, AlertTriangle, MessageSquare, Terminal, Eye } from "lucide-react";
import { apiRequest, formatDate } from "../utils";

export default function Security({ role, setActiveTab, setPreseededChatPrompt }) {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState("");

  const fetchSecurityIssues = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const data = await apiRequest("/api/security/issues");
      setIssues(data);
    } catch (err) {
      console.error("Security pull failed", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSecurityIssues();
  }, []);

  const handleTriggerScan = async () => {
    if (role === "Viewer") return;
    setScanning(true);
    setScanResult("");
    try {
      const res = await apiRequest("/api/security/scan", { method: "POST" });
      setScanResult(`Audit finished: ${res.message}`);
      // Refresh list
      const data = await apiRequest("/api/security/issues");
      setIssues(data);
    } catch (err) {
      setScanResult(`Audit failed: ${err.message}`);
    } finally {
      setScanning(false);
    }
  };

  // Cross reference security issue to AI chat
  const handleAskAI = (issue) => {
    const promptText = `I ran a security audit and got a Critical/High security warning in my "${issue.target}" configuration:\n\n* **Category:** ${issue.category}\n* **Vulnerability:** ${issue.description}\n* **Copilot Suggestion:** ${issue.suggestion}\n\nCan you write the exact hardened configuration file (or code changes) to resolve this issue and protect my system?`;
    setPreseededChatPrompt(promptText);
    setActiveTab("AI Chat");
  };

  // Severities counts
  const criticalCount = issues.filter((i) => i.severity === "Critical").length;
  const highCount = issues.filter((i) => i.severity === "High").length;
  const mediumCount = issues.filter((i) => i.severity === "Medium").length;

  const getSeverityBadge = (sev) => {
    const map = {
      Critical: "bg-cyber-red/20 border-cyber-red/50 text-cyber-red animate-pulse-glow font-bold",
      High: "bg-cyber-red/10 border-cyber-red/30 text-cyber-red",
      Medium: "bg-cyber-yellow/10 border-cyber-yellow/20 text-cyber-yellow",
      Low: "bg-cyber-blue/10 border-cyber-blue/20 text-cyber-blue"
    };
    return (
      <span className={`px-2 py-0.5 border text-[10px] font-mono rounded ${map[sev] || map.Low}`}>
        {sev}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Overview stats header */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        
        {/* Run Scanner trigger card */}
        <div className="glass-panel p-5 border border-cyber-border lg:col-span-1 flex flex-col justify-between min-h-[160px]">
          <div>
            <h3 className="text-xs uppercase font-mono tracking-wider text-cyber-grey">Security Scanner Control</h3>
            <p className="text-[10px] text-cyber-grey font-mono mt-1">Audit Dockerfiles & YAML values</p>
          </div>
          {role !== "Viewer" ? (
            <button
              onClick={handleTriggerScan}
              disabled={scanning}
              className="w-full mt-3 py-2 bg-gradient-to-r from-cyber-red/80 to-pink-600/80 hover:from-cyber-red hover:to-pink-500 text-slate-900 font-bold rounded-lg shadow-glow-red transition-all duration-200 text-xs font-mono flex items-center justify-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${scanning ? "animate-spin" : ""}`} />
              {scanning ? "Auditing Repository..." : "Run Security Scan"}
            </button>
          ) : (
            <div className="text-[10px] text-cyber-yellow font-mono mt-2 bg-slate-950 p-2 rounded border border-cyber-yellow/10">
              ⚠️ Scan trigger restricted to Admin / Operator permissions.
            </div>
          )}
        </div>

        {/* Counts summary widgets */}
        <div className="lg:col-span-3 grid grid-cols-3 gap-4">
          <div className="glass-panel p-5 border border-cyber-red/20 bg-cyber-red/5 flex flex-col justify-between">
            <span className="text-xs font-mono text-cyber-red">Critical Severity</span>
            <span className="text-3xl font-extrabold font-mono text-cyber-red mt-2">{criticalCount}</span>
            <span className="text-[9px] text-cyber-grey font-mono uppercase mt-1">Requires Immediate Fix</span>
          </div>

          <div className="glass-panel p-5 border border-cyber-red/10 bg-slate-950/40 flex flex-col justify-between">
            <span className="text-xs font-mono text-slate-300">High Severity</span>
            <span className="text-3xl font-extrabold font-mono text-slate-200 mt-2">{highCount}</span>
            <span className="text-[9px] text-cyber-grey font-mono uppercase mt-1">Credential Leaks</span>
          </div>

          <div className="glass-panel p-5 border border-cyber-yellow/10 bg-slate-950/40 flex flex-col justify-between">
            <span className="text-xs font-mono text-cyber-yellow">Medium Severity</span>
            <span className="text-3xl font-extrabold font-mono text-cyber-yellow mt-2">{mediumCount}</span>
            <span className="text-[9px] text-cyber-grey font-mono uppercase mt-1">Insecure Base Images</span>
          </div>
        </div>

      </div>

      {/* Scanner execution log console */}
      {scanResult && (
        <div className="glass-panel p-4 bg-slate-950/80 border-cyber-border/40 font-mono text-xs flex items-center justify-between gap-3 text-cyber-blue">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyber-blue animate-pulse"></span>
            {scanResult}
          </div>
          <button
            onClick={() => setScanResult("")}
            className="text-[10px] text-cyber-grey hover:text-slate-200"
          >
            Clear Log
          </button>
        </div>
      )}

      {/* Vuln table */}
      <div className="glass-panel p-5">
        <h3 className="text-sm font-bold font-mono uppercase tracking-wide mb-4 border-b border-cyber-border pb-3 flex items-center gap-2">
          {issues.length > 0 ? (
            <ShieldAlert className="w-4.5 h-4.5 text-cyber-red animate-pulse" />
          ) : (
            <ShieldCheck className="w-4.5 h-4.5 text-cyber-green" />
          )}
          Identified Vulnerability catalog
        </h3>

        {loading ? (
          <div className="py-12 flex justify-center">
            <span className="w-8 h-8 border-2 border-cyber-blue border-t-transparent rounded-full animate-spin"></span>
          </div>
        ) : issues.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-cyber-grey">
            <ShieldCheck className="w-12 h-12 text-cyber-green mb-2 animate-bounce" />
            <h4 className="text-sm font-bold font-mono text-slate-200">Zero Security Leaks Detected</h4>
            <p className="text-xs mt-1">Run security scan to audit project files.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {issues.map((i) => (
              <div
                key={i.id}
                className="p-4 border border-cyber-border rounded-lg bg-slate-950/40 hover:border-slate-800 transition-all duration-200"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-mono font-bold bg-slate-900 border border-cyber-border px-1.5 py-0.5 rounded text-cyber-blue uppercase shrink-0">
                      {i.category}
                    </span>
                    <span className="text-xs font-mono text-cyber-grey truncate max-w-[250px]" title={i.target}>
                      File: {i.target}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {getSeverityBadge(i.severity)}
                  </div>
                </div>

                <p className="text-xs font-sans text-slate-200 font-semibold mt-1">
                  {i.description}
                </p>

                <div className="mt-3 p-3 bg-slate-900/30 rounded border border-cyber-border/30 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <p className="text-xs text-slate-300 leading-normal flex-1">
                    <strong className="text-cyber-purple font-mono uppercase text-[10px] tracking-wider block mb-0.5">Remediation Guide:</strong>
                    {i.suggestion}
                  </p>
                  {role !== "Viewer" && (
                    <button
                      onClick={() => handleAskAI(i)}
                      className="shrink-0 flex items-center justify-center gap-1.5 px-3 py-1.5 bg-cyber-purple/15 hover:bg-cyber-purple hover:text-slate-900 border border-cyber-purple/30 text-cyber-purple text-xs font-mono rounded transition-all duration-200"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Harden Configuration
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
