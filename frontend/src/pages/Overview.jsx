import React, { useEffect, useState } from "react";
import { Cpu, Database, AlertOctagon, RefreshCw, CheckCircle, Shield, ArrowUpRight, Container } from "lucide-react";
import { apiRequest, formatDate } from "../utils";

export default function Overview({ role }) {
  const [metrics, setMetrics] = useState({
    cpu_overall: 45,
    ram_overall: 60,
    running_containers: 4,
    stopped_containers: 2,
    unhealthy_pods: 2,
    total_alerts: 3,
    health_score: 85
  });
  const [alerts, setAlerts] = useState([]);
  const [cpuHistory, setCpuHistory] = useState([40, 42, 45, 38, 41, 46, 44, 45, 43, 45]);
  const [ramHistory, setRamHistory] = useState([58, 59, 60, 60, 61, 59, 60, 60, 59, 60]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);
    try {
      // 1. Fetch metrics
      const metricData = await apiRequest("/api/monitoring/metrics");
      setMetrics(metricData);
      
      // Update historical arrays
      setCpuHistory(prev => [...prev.slice(1), metricData.cpu_overall]);
      setRamHistory(prev => [...prev.slice(1), metricData.ram_overall]);

      // 2. Fetch alerts
      const alertData = await apiRequest("/api/alerts?resolved=false");
      setAlerts(alertData.slice(0, 4)); // Get top 4 unresolved alerts
    } catch (err) {
      console.error("Dashboard pull failed", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    // Set auto refresh interval every 3 seconds
    const interval = setInterval(() => {
      fetchDashboardData(true);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleResolveAlert = async (alertId) => {
    try {
      await apiRequest(`/api/alerts/${alertId}/resolve`, { method: "POST" });
      fetchDashboardData(true);
    } catch (err) {
      alert(err.message || "Failed to resolve alert");
    }
  };

  // SVG Chart Helper
  const renderSvgChart = (data, color, min = 0, max = 100) => {
    const width = 500;
    const height = 120;
    const padding = 10;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;
    const pointsCount = data.length;

    const points = data.map((val, idx) => {
      const x = padding + (idx / (pointsCount - 1)) * chartWidth;
      // Invert Y since SVG (0,0) is top-left
      const normVal = (val - min) / (max - min);
      const y = padding + chartHeight - normVal * chartHeight;
      return `${x},${y}`;
    }).join(" ");

    // For linear gradient area fill
    const pathFill = data.map((val, idx) => {
      const x = padding + (idx / (pointsCount - 1)) * chartWidth;
      const normVal = (val - min) / (max - min);
      const y = padding + chartHeight - normVal * chartHeight;
      return `${x},${y}`;
    });
    
    const fillPoints = `
      ${padding},${padding + chartHeight} 
      ${pathFill.join(" ")} 
      ${padding + chartWidth},${padding + chartHeight}
    `;

    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id={`grad-${color}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <stop offset="100%" stopColor={color} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        
        {/* Horizontal grid lines */}
        <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="rgba(255,255,255,0.05)" strokeDasharray="3,3" />
        <line x1={padding} y1={padding + chartHeight/2} x2={width - padding} y2={padding + chartHeight/2} stroke="rgba(255,255,255,0.05)" strokeDasharray="3,3" />
        <line x1={padding} y1={padding + chartHeight} x2={width - padding} y2={padding + chartHeight} stroke="rgba(255,255,255,0.1)" />

        {/* Fill */}
        <polygon points={fillPoints} fill={`url(#grad-${color})`} />

        {/* Line */}
        <polyline
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          points={points}
          className="transition-all duration-300"
        />

        {/* Last active point dot */}
        {data.length > 0 && (() => {
          const val = data[data.length - 1];
          const x = padding + chartWidth;
          const y = padding + chartHeight - ((val - min) / (max - min)) * chartHeight;
          return (
            <circle cx={x} cy={y} r="5" fill={color} className="animate-ping" />
          );
        })()}
      </svg>
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-140px)]">
        <div className="w-10 h-10 border-4 border-cyber-blue border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="font-mono text-sm text-cyber-grey">Aggregating Cloud telemetry logs...</p>
      </div>
    );
  }

  // Determine health bar color
  const getHealthColorClass = (score) => {
    if (score >= 90) return "text-cyber-green border-cyber-green/30 shadow-glow-green";
    if (score >= 75) return "text-cyber-yellow border-cyber-yellow/30 shadow-glow-yellow";
    return "text-cyber-red border-cyber-red/30 shadow-glow-red";
  };

  return (
    <div className="space-y-6">
      {/* Header controls */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold font-sans">Operational Overview</h2>
          <p className="text-xs text-cyber-grey font-mono">Telemetry auto-refreshes in real-time</p>
        </div>
        <button
          onClick={() => fetchDashboardData()}
          disabled={refreshing}
          className="p-2 border border-cyber-border rounded-lg bg-cyber-card text-cyber-grey hover:text-slate-100 transition-colors flex items-center gap-2 text-xs font-mono"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          Force Sync
        </button>
      </div>

      {/* Metrics Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Health score widget */}
        <div className={`glass-panel p-5 border flex flex-col justify-between ${getHealthColorClass(metrics.health_score)}`}>
          <div className="flex justify-between items-start">
            <span className="text-xs uppercase font-mono tracking-wider text-cyber-grey">System Health</span>
            <Shield className="w-5 h-5" />
          </div>
          <div className="my-3 flex items-baseline gap-1">
            <span className="text-4xl font-extrabold tracking-tight">{metrics.health_score}</span>
            <span className="text-sm font-mono">/100</span>
          </div>
          <div className="text-xs text-slate-300 font-sans flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${metrics.health_score >= 80 ? 'bg-cyber-green' : 'bg-cyber-red'} animate-pulse`}></span>
            {metrics.health_score >= 90 ? "Stable Cluster State" : metrics.health_score >= 75 ? "Warning Alerts Active" : "Immediate Action Required"}
          </div>
        </div>

        {/* CPU utilization */}
        <div className="glass-panel p-5 flex flex-col justify-between">
          <div className="flex justify-between items-start text-cyber-blue">
            <span className="text-xs uppercase font-mono tracking-wider text-cyber-grey">Overall CPU</span>
            <Cpu className="w-5 h-5" />
          </div>
          <div className="my-3 flex items-baseline gap-1 text-slate-100">
            <span className="text-4xl font-extrabold tracking-tight">{metrics.cpu_overall}</span>
            <span className="text-sm font-mono text-cyber-blue">%</span>
          </div>
          <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
            <div className="bg-cyber-blue h-full transition-all duration-300" style={{ width: `${metrics.cpu_overall}%` }}></div>
          </div>
        </div>

        {/* RAM utilization */}
        <div className="glass-panel p-5 flex flex-col justify-between">
          <div className="flex justify-between items-start text-cyber-purple">
            <span className="text-xs uppercase font-mono tracking-wider text-cyber-grey">RAM Allocated</span>
            <Database className="w-5 h-5" />
          </div>
          <div className="my-3 flex items-baseline gap-1 text-slate-100">
            <span className="text-4xl font-extrabold tracking-tight">{metrics.ram_overall}</span>
            <span className="text-sm font-mono text-cyber-purple">%</span>
          </div>
          <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
            <div className="bg-cyber-purple h-full transition-all duration-300" style={{ width: `${metrics.ram_overall}%` }}></div>
          </div>
        </div>

        {/* Container / Pod statuses */}
        <div className="glass-panel p-5 flex flex-col justify-between">
          <div className="flex justify-between items-start text-cyber-green">
            <span className="text-xs uppercase font-mono tracking-wider text-cyber-grey">Container Orchestration</span>
            <Container className="w-5 h-5" />
          </div>
          <div className="my-2 space-y-1">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-cyber-grey">Docker Active:</span>
              <span className="text-slate-100">{metrics.running_containers} Running</span>
            </div>
            <div className="flex justify-between text-xs font-mono">
              <span className="text-cyber-grey">K8s Anomalies:</span>
              <span className={metrics.unhealthy_pods > 0 ? "text-cyber-red" : "text-cyber-green"}>
                {metrics.unhealthy_pods} Failed Pods
              </span>
            </div>
          </div>
          <div className="text-xs border-t border-cyber-border/40 pt-2 text-cyber-grey font-mono flex items-center justify-between">
            <span>Alert Feeds:</span>
            <span className="text-cyber-yellow">{metrics.total_alerts} Pending</span>
          </div>
        </div>
      </div>

      {/* Resource Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-bold font-mono uppercase tracking-wide text-cyber-blue">CPU Telemetry (Last 30s)</h3>
            <span className="text-xs font-mono text-slate-400">{metrics.cpu_overall}% Current</span>
          </div>
          <div className="h-32 flex items-end">
            {renderSvgChart(cpuHistory, "#38bdf8", 0, 100)}
          </div>
        </div>

        <div className="glass-panel p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-bold font-mono uppercase tracking-wide text-cyber-purple">RAM Allocation Profile</h3>
            <span className="text-xs font-mono text-slate-400">{metrics.ram_overall}% Current</span>
          </div>
          <div className="h-32 flex items-end">
            {renderSvgChart(ramHistory, "#a78bfa", 0, 100)}
          </div>
        </div>
      </div>

      {/* Alerts Incident Feed */}
      <div className="glass-panel p-5">
        <div className="flex justify-between items-center mb-4 border-b border-cyber-border pb-3">
          <h3 className="text-sm font-bold font-mono uppercase tracking-wide flex items-center gap-2">
            <AlertOctagon className="w-4.5 h-4.5 text-cyber-yellow" />
            Unresolved Incidents Feeds
          </h3>
          <span className="px-2 py-0.5 rounded-full text-xs font-mono bg-cyber-red/10 border border-cyber-red/20 text-cyber-red">
            {alerts.length} Critical
          </span>
        </div>

        {alerts.length === 0 ? (
          <div className="py-6 flex flex-col items-center justify-center text-cyber-grey">
            <CheckCircle className="w-10 h-10 text-cyber-green mb-2" />
            <p className="text-sm font-mono">All operations normal. No active alerts.</p>
          </div>
        ) : (
          <div className="divide-y divide-cyber-border/40">
            {alerts.map((alert) => (
              <div key={alert.id} className="py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 first:pt-0 last:pb-0">
                <div className="flex items-start gap-3">
                  <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                    alert.severity === "Critical" ? "bg-cyber-red animate-pulse" :
                    alert.severity === "High" ? "bg-cyber-red" : "bg-cyber-yellow"
                  }`}></span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono bg-slate-900 border border-cyber-border px-1.5 py-0.5 rounded text-cyber-blue">
                        {alert.source}
                      </span>
                      <span className="text-[10px] text-cyber-grey font-mono">
                        {formatDate(alert.created_at)}
                      </span>
                    </div>
                    <p className="text-sm font-sans text-slate-200 mt-1">{alert.message}</p>
                  </div>
                </div>
                {role !== "Viewer" && (
                  <button
                    onClick={() => handleResolveAlert(alert.id)}
                    className="self-end md:self-center shrink-0 px-3 py-1 bg-cyber-green/10 hover:bg-cyber-green hover:text-slate-900 border border-cyber-green/30 text-cyber-green text-xs font-mono rounded transition-all duration-200"
                  >
                    Acknowledge & Resolve
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
