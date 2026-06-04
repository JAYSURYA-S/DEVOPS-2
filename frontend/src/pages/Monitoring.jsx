import React, { useEffect, useState } from "react";
import { Container, Play, Square, RotateCcw, AlertTriangle, ShieldAlert, CheckCircle, Terminal, HelpCircle, Server } from "lucide-react";
import { apiRequest } from "../utils";

export default function Monitoring({ role }) {
  const [subTab, setSubTab] = useState("docker"); // docker or k8s
  const [containers, setContainers] = useState([]);
  const [pods, setPods] = useState([]);
  const [selectedPodDiagnostics, setSelectedPodDiagnostics] = useState(null);
  const [selectedPodName, setSelectedPodName] = useState("");
  const [loading, setLoading] = useState(true);
  const [actioning, setActioning] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (subTab === "docker") {
        const data = await apiRequest("/api/monitoring/containers");
        setContainers(data);
      } else {
        const data = await apiRequest("/api/monitoring/pods");
        setPods(data);
      }
    } catch (err) {
      console.error("Monitoring fetch failure", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Poll data every 4 seconds to simulate active traffic
    const interval = setInterval(() => {
      fetchData();
    }, 4000);
    return () => clearInterval(interval);
  }, [subTab]);

  const handleContainerAction = async (containerId, action) => {
    setActioning(true);
    try {
      const res = await apiRequest(`/api/monitoring/containers/${containerId}/action`, {
        method: "POST",
        body: JSON.stringify({ action })
      });
      // Force reload list
      const data = await apiRequest("/api/monitoring/containers");
      setContainers(data);
    } catch (err) {
      alert("Failed container action: " + err.message);
    } finally {
      setActioning(false);
    }
  };

  const handleDiagnosePod = async (podName, status) => {
    setSelectedPodName(podName);
    try {
      const data = await apiRequest(`/api/monitoring/pods/${podName}/diagnose?status=${status}`);
      setSelectedPodDiagnostics(data);
    } catch (err) {
      alert("Failed to load pod diagnostics: " + err.message);
    }
  };

  const handleFixPod = async (podName) => {
    try {
      await apiRequest(`/api/monitoring/pods/${podName}/fix`, { method: "POST" });
      setSelectedPodDiagnostics(null);
      // Reload pods
      const data = await apiRequest("/api/monitoring/pods");
      setPods(data);
    } catch (err) {
      alert("Auto-recovery script failed: " + err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub tabs switches */}
      <div className="flex justify-between items-center border-b border-cyber-border pb-3">
        <div className="flex gap-2">
          <button
            onClick={() => setSubTab("docker")}
            className={`px-4 py-2 text-xs font-mono rounded-lg border transition-all duration-200 ${
              subTab === "docker"
                ? "bg-cyber-blue/15 border-cyber-blue text-cyber-blue shadow-glow-blue/20"
                : "bg-slate-900/40 border-cyber-border/40 text-cyber-grey hover:text-slate-200"
            }`}
          >
            Docker Monitoring
          </button>
          <button
            onClick={() => setSubTab("k8s")}
            className={`px-4 py-2 text-xs font-mono rounded-lg border transition-all duration-200 ${
              subTab === "k8s"
                ? "bg-cyber-purple/15 border-cyber-purple text-cyber-purple shadow-glow-purple/20"
                : "bg-slate-900/40 border-cyber-border/40 text-cyber-grey hover:text-slate-200"
            }`}
          >
            Kubernetes Inspection
          </button>
        </div>
        <div className="text-[10px] text-cyber-grey font-mono uppercase">
          Agent Scope: {role}
        </div>
      </div>

      {subTab === "docker" ? (
        /* DOCKER MONITORING SECTION */
        <div className="space-y-4">
          {loading && containers.length === 0 ? (
            <div className="py-12 flex justify-center">
              <span className="w-8 h-8 border-2 border-cyber-blue border-t-transparent rounded-full animate-spin"></span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {containers.map((c) => (
                <div
                  key={c.container_id}
                  className={`glass-panel p-5 border flex flex-col justify-between h-[210px] ${
                    c.status === "stopped" ? "border-cyber-red/20 bg-cyber-red/5" :
                    c.status === "restarting" ? "border-cyber-yellow/20 animate-pulse-glow" :
                    "border-cyber-border/60"
                  }`}
                >
                  <div>
                    {/* Header info */}
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold font-mono truncate text-slate-100">{c.name}</h4>
                        <p className="text-[10px] text-cyber-grey truncate font-mono mt-0.5">{c.image}</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-mono shrink-0 ${
                        c.status === "running" ? "bg-cyber-green/10 text-cyber-green border border-cyber-green/20" :
                        c.status === "restarting" ? "bg-cyber-yellow/10 text-cyber-yellow border border-cyber-yellow/20" :
                        "bg-cyber-red/10 text-cyber-red border border-cyber-red/20"
                      }`}>
                        {c.status}
                      </span>
                    </div>

                    {/* Stats metrics */}
                    {c.status === "running" ? (
                      <div className="grid grid-cols-2 gap-4 my-4">
                        <div>
                          <p className="text-[10px] text-cyber-grey uppercase font-mono">CPU Load</p>
                          <p className="text-md font-bold font-mono text-slate-200 mt-0.5">{c.cpu_usage}%</p>
                          <div className="bg-slate-900 rounded-full h-1 mt-1 overflow-hidden">
                            <div className="bg-cyber-blue h-full" style={{ width: `${c.cpu_usage}%` }}></div>
                          </div>
                        </div>
                        <div>
                          <p className="text-[10px] text-cyber-grey uppercase font-mono">RAM Allocated</p>
                          <p className="text-md font-bold font-mono text-slate-200 mt-0.5">{c.ram_usage} MB</p>
                          <div className="bg-slate-900 rounded-full h-1 mt-1 overflow-hidden">
                            <div className="bg-cyber-purple h-full" style={{ width: `${Math.min(100, (c.ram_usage / 1024) * 100)}%` }}></div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="my-4 py-3 bg-slate-950/40 rounded border border-cyber-border/20 text-center text-xs text-cyber-grey font-mono flex items-center justify-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 text-cyber-red" />
                        No active resource telemetry available.
                      </div>
                    )}
                  </div>

                  {/* Actions buttons */}
                  <div className="flex justify-between items-center border-t border-cyber-border/40 pt-3 text-[10px] font-mono">
                    <span className="text-cyber-grey truncate max-w-[120px]">
                      {c.ports ? `Bind: ${c.ports}` : "No ports bound"}
                    </span>

                    {role !== "Viewer" && (
                      <div className="flex gap-1.5 shrink-0">
                        {c.status === "running" ? (
                          <>
                            <button
                              onClick={() => handleContainerAction(c.container_id, "restart")}
                              disabled={actioning}
                              className="p-1 border border-cyber-blue/30 text-cyber-blue bg-cyber-blue/5 hover:bg-cyber-blue hover:text-slate-900 rounded"
                              title="Restart container"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleContainerAction(c.container_id, "stop")}
                              disabled={actioning}
                              className="p-1 border border-cyber-red/30 text-cyber-red bg-cyber-red/5 hover:bg-cyber-red hover:text-slate-900 rounded"
                              title="Stop container"
                            >
                              <Square className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => handleContainerAction(c.container_id, "start")}
                            disabled={actioning}
                            className="p-1.5 border border-cyber-green/30 text-cyber-green bg-cyber-green/5 hover:bg-cyber-green hover:text-slate-900 rounded flex items-center gap-1 text-[9px]"
                          >
                            <Play className="w-3 h-3" />
                            START
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* KUBERNETES DIAGNOSTICS SECTION */
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Pod list */}
          <div className="xl:col-span-2 glass-panel p-5">
            <h3 className="text-sm font-bold font-mono uppercase tracking-wide mb-4">ReplicaSet Pod Status</h3>
            {loading && pods.length === 0 ? (
              <div className="py-6 flex justify-center">
                <span className="w-6 h-6 border-2 border-cyber-purple border-t-transparent rounded-full animate-spin"></span>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono border-collapse">
                  <thead>
                    <tr className="border-b border-cyber-border/60 text-cyber-grey">
                      <th className="py-2.5">Namespace</th>
                      <th className="py-2.5">Pod Name</th>
                      <th className="py-2.5">Status</th>
                      <th className="py-2.5 text-center">Restarts</th>
                      <th className="py-2.5">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cyber-border/30 text-slate-200">
                    {pods.map((p) => {
                      const isUnhealthy = p.status !== "Running";
                      return (
                        <tr key={p.id} className={isUnhealthy ? "bg-cyber-red/5" : ""}>
                          <td className="py-3 text-cyber-grey">{p.namespace}</td>
                          <td className="py-3 font-semibold truncate max-w-[200px]" title={p.pod_name}>
                            {p.pod_name}
                          </td>
                          <td className="py-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] ${
                              p.status === "Running" ? "bg-cyber-green/10 text-cyber-green border border-cyber-green/20" :
                              p.status === "Pending" ? "bg-cyber-yellow/10 text-cyber-yellow border border-cyber-yellow/20" :
                              "bg-cyber-red/10 text-cyber-red border border-cyber-red/30"
                            }`}>
                              {p.status}
                            </span>
                          </td>
                          <td className={`py-3 text-center ${p.restarts > 5 ? 'text-cyber-red font-bold' : ''}`}>
                            {p.restarts}
                          </td>
                          <td className="py-3">
                            {isUnhealthy ? (
                              <button
                                onClick={() => handleDiagnosePod(p.pod_name, p.status)}
                                className="px-2.5 py-1 bg-cyber-purple/10 border border-cyber-purple/30 text-cyber-purple hover:bg-cyber-purple hover:text-slate-900 rounded transition-all duration-200 text-[10px]"
                              >
                                Diagnose Failure
                              </button>
                            ) : (
                              <span className="text-[10px] text-cyber-green flex items-center gap-1">
                                <CheckCircle className="w-3.5 h-3.5" /> Healthy
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Diagnostics Terminal Card */}
          <div className="xl:col-span-1 glass-panel p-5 flex flex-col justify-between min-h-[400px]">
            <div>
              <h3 className="text-sm font-bold font-mono uppercase tracking-wide mb-4 flex items-center gap-2 border-b border-cyber-border pb-3">
                <Terminal className="w-4.5 h-4.5 text-cyber-purple" />
                Copilot Diagnostic Terminal
              </h3>
              
              {selectedPodDiagnostics ? (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs uppercase text-cyber-grey font-mono">Incident Target</h4>
                    <p className="text-xs font-mono font-bold text-slate-200 mt-1">{selectedPodName}</p>
                  </div>
                  <div>
                    <h4 className="text-xs uppercase text-cyber-grey font-mono">Root Cause Profile</h4>
                    <p className="text-xs text-slate-300 font-sans leading-relaxed mt-1">
                      {selectedPodDiagnostics.reason}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-xs uppercase text-cyber-grey font-mono mb-1.5">Recommended Actions</h4>
                    <div className="cyber-terminal py-2 px-2.5 text-xs text-purple-400 font-mono rounded select-all">
                      {selectedPodDiagnostics.commands.map((cmd, i) => (
                        <div key={i} className="first:mt-0 mt-1">
                          $ {cmd}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="text-xs uppercase text-cyber-grey font-mono">Debugging Checklist</h4>
                    <ul className="list-decimal list-inside text-[11px] text-slate-300 mt-1 space-y-1">
                      {selectedPodDiagnostics.steps.map((s, idx) => (
                        <li key={idx} className="leading-normal">{s}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="py-12 flex flex-col items-center justify-center text-cyber-grey text-center">
                  <HelpCircle className="w-10 h-10 mb-2" />
                  <p className="text-xs font-mono">Select an unhealthy pod in the list to execute troubleshooting diagnostics.</p>
                </div>
              )}
            </div>

            {selectedPodDiagnostics && role !== "Viewer" && (
              <button
                onClick={() => handleFixPod(selectedPodName)}
                className="w-full mt-4 py-2 bg-gradient-to-r from-cyber-purple to-indigo-500 hover:from-indigo-400 hover:to-cyber-purple text-slate-900 font-bold rounded-lg shadow-glow-purple transition-all duration-200 text-xs font-mono flex items-center justify-center gap-1.5"
              >
                <Server className="w-3.5 h-3.5" />
                Run Auto-Recovery Script
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
