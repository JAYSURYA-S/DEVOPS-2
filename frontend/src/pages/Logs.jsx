import React, { useEffect, useState } from "react";
import { Upload, FileText, Search, AlertTriangle, ShieldAlert, CheckCircle, ArrowRight, MessageSquare, Terminal } from "lucide-react";
import { apiRequest, formatDate } from "../utils";

export default function Logs({ role, setActiveTab, setPreseededChatPrompt }) {
  const [logsHistory, setLogsHistory] = useState([]);
  const [selectedLog, setSelectedLog] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const fetchLogsHistory = async () => {
    setLoadingHistory(true);
    try {
      const data = await apiRequest("/api/logs/history");
      setLogsHistory(data);
      if (data.length > 0 && !selectedLog) {
        // Auto-select latest log for details
        fetchLogDetails(data[0].id);
      }
    } catch (err) {
      console.error("Failed to load logs history", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const fetchLogDetails = async (logId) => {
    try {
      const data = await apiRequest(`/api/logs/${logId}`);
      setSelectedLog(data);
    } catch (err) {
      alert("Failed to load log details: " + err.message);
    }
  };

  useEffect(() => {
    fetchLogsHistory();
  }, []);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.name.endsWith(".log") && !file.name.endsWith(".txt")) {
      setUploadError("Only .log and .txt files are supported.");
      return;
    }

    setUploadError("");
    setUploading(true);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const result = await apiRequest("/api/logs/upload", {
        method: "POST",
        body: formData
      });
      setSelectedLog(result);
      fetchLogsHistory();
    } catch (err) {
      setUploadError(err.message || "Failed to upload log file.");
    } finally {
      setUploading(false);
    }
  };

  // Cross-reference logs to AI chat
  const handleAskAI = (issue) => {
    const promptText = `I got a "${issue.issue_type}" severity error in my logs:\n\`\`\`\nLine ${issue.line}: ${issue.content}\n\`\`\`\nDevOpsGPT suggestion is: "${issue.suggestion}". Can you explain this error in detail and give me a step-by-step resolution plan?`;
    setPreseededChatPrompt(promptText);
    setActiveTab("AI Chat");
  };

  // Get color by severity
  const getSeverityBadge = (sev) => {
    const colors = {
      Low: "bg-cyber-blue/10 border-cyber-blue/30 text-cyber-blue",
      Medium: "bg-cyber-yellow/10 border-cyber-yellow/30 text-cyber-yellow",
      High: "bg-cyber-red/10 border-cyber-red/30 text-cyber-red",
      Critical: "bg-cyber-red/20 border-cyber-red/50 text-cyber-red animate-pulse-glow"
    };
    return (
      <span className={`px-2 py-0.5 border text-[10px] font-mono rounded ${colors[sev] || colors.Low}`}>
        {sev}
      </span>
    );
  };

  // Filtering logic
  const filteredIssues = selectedLog
    ? selectedLog.detected_issues.filter(issue => {
        const matchesQuery = !searchQuery || 
          issue.content.toLowerCase().includes(searchQuery.toLowerCase()) || 
          issue.issue_type.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesSeverity = !severityFilter || issue.severity === severityFilter;
        return matchesQuery && matchesSeverity;
      })
    : [];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 h-[calc(100vh-140px)]">
      
      {/* LEFT COLUMN: Uploader & Upload History */}
      <div className="xl:col-span-1 flex flex-col gap-6">
        
        {/* Upload Container */}
        {role !== "Viewer" && (
          <div className="glass-panel p-5">
            <h3 className="text-sm font-bold font-mono uppercase tracking-wide mb-4">Ingest Deployment Logs</h3>
            <div className="border border-dashed border-cyber-border rounded-lg p-6 text-center hover:border-cyber-blue hover:bg-cyber-blue/5 transition-all duration-300 relative group cursor-pointer">
              <input
                type="file"
                onChange={handleFileUpload}
                disabled={uploading}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <Upload className="w-8 h-8 text-cyber-grey group-hover:text-cyber-blue mx-auto mb-2 transition-colors" />
              {uploading ? (
                <div className="text-xs text-cyber-grey font-mono flex items-center justify-center gap-1.5">
                  <span className="w-3.5 h-3.5 border-2 border-cyber-blue border-t-transparent rounded-full animate-spin"></span>
                  Running Regex Parser...
                </div>
              ) : (
                <>
                  <p className="text-sm font-sans text-slate-200">Drag log file or click to browse</p>
                  <p className="text-[10px] text-cyber-grey mt-1 font-mono">Supports .txt, .log formats (max 5MB)</p>
                </>
              )}
            </div>
            {uploadError && (
              <p className="mt-3 text-xs text-cyber-red font-mono flex items-center gap-1">
                <AlertTriangle className="w-3 h-3 shrink-0" />
                {uploadError}
              </p>
            )}
          </div>
        )}

        {/* History List */}
        <div className="glass-panel p-5 flex-1 flex flex-col min-h-[250px]">
          <h3 className="text-sm font-bold font-mono uppercase tracking-wide mb-3">Scanned Logs Audits</h3>
          {loadingHistory ? (
            <div className="flex-1 flex items-center justify-center">
              <span className="w-6 h-6 border-2 border-cyber-blue border-t-transparent rounded-full animate-spin"></span>
            </div>
          ) : logsHistory.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-cyber-grey font-mono text-xs">
              No previous audit records.
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {logsHistory.map((log) => (
                <button
                  key={log.id}
                  onClick={() => fetchLogDetails(log.id)}
                  className={`w-full text-left p-3 border rounded-lg transition-all duration-200 flex items-center justify-between gap-3 ${
                    selectedLog?.id === log.id
                      ? "bg-cyber-blue/10 border-cyber-blue/40 shadow-glow-blue"
                      : "bg-slate-900/40 border-cyber-border/60 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-cyber-grey shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-mono truncate text-slate-200">{log.filename}</p>
                      <p className="text-[10px] text-cyber-grey mt-0.5 font-mono">{formatDate(log.created_at)}</p>
                    </div>
                  </div>
                  {getSeverityBadge(log.severity)}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Details Log Viewer */}
      <div className="xl:col-span-2 glass-panel p-5 flex flex-col h-full min-h-[400px]">
        {selectedLog ? (
          <div className="flex flex-col h-full">
            {/* Header info */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-cyber-border pb-4 mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-md font-bold font-mono text-slate-100">{selectedLog.filename}</h3>
                  {getSeverityBadge(selectedLog.severity)}
                </div>
                <p className="text-xs text-cyber-grey mt-1 font-sans">{selectedLog.summary}</p>
              </div>
            </div>

            {/* Filter Search */}
            <div className="flex flex-col md:flex-row gap-3 mb-4">
              <div className="relative flex-1">
                <span className="absolute left-3 top-2.5 text-cyber-grey">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder="Regex or text keyword filter..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 glass-input"
                />
              </div>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="glass-input md:w-44 font-mono text-xs cursor-pointer"
              >
                <option value="">All Severities</option>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            {/* Audit Issues table */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {filteredIssues.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-cyber-grey">
                  <CheckCircle className="w-10 h-10 text-cyber-green mb-2" />
                  <p className="text-sm font-mono">No matching errors detected inside logs.</p>
                </div>
              ) : (
                filteredIssues.map((issue, idx) => (
                  <div
                    key={idx}
                    className={`p-4 border rounded-lg bg-slate-950/80 transition-all duration-300 ${
                      issue.severity === "Critical" ? "border-cyber-red/40 shadow-glow-red/20" :
                      issue.severity === "High" ? "border-cyber-red/20" :
                      issue.severity === "Medium" ? "border-cyber-yellow/20" : "border-cyber-border/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono bg-slate-900 border border-slate-800 text-cyber-grey px-1.5 py-0.5 rounded">
                          Line {issue.line}
                        </span>
                        <span className="text-xs font-mono text-slate-300 font-bold">
                          {issue.issue_type}
                        </span>
                      </div>
                      {getSeverityBadge(issue.severity)}
                    </div>
                    
                    {/* Log text snippet */}
                    <div className="cyber-terminal py-2.5 px-3 bg-slate-950 border border-slate-900 text-xs font-mono text-red-400/90 rounded leading-relaxed mb-3">
                      {issue.content}
                    </div>

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-900/30 p-2.5 rounded border border-cyber-border/30">
                      <p className="text-xs text-slate-300 flex-1">
                        <strong className="text-cyber-blue font-mono">Fix Suggestion:</strong> {issue.suggestion}
                      </p>
                      <button
                        onClick={() => handleAskAI(issue)}
                        className="shrink-0 flex items-center justify-center gap-1 px-3 py-1 bg-cyber-blue/10 border border-cyber-blue/20 text-cyber-blue hover:bg-cyber-blue hover:text-slate-900 text-xs font-mono rounded transition-all duration-200"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Troubleshoot with AI
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-cyber-grey py-12">
            <Terminal className="w-12 h-12 text-cyber-grey mb-3" />
            <p className="text-sm font-mono">Select or upload a log file to view findings.</p>
          </div>
        )}
      </div>

    </div>
  );
}
