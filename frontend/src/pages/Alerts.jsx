import React, { useEffect, useState } from "react";
import { AlertCircle, BellRing, Settings, CheckCircle, Mail, Send, Radio } from "lucide-react";
import { apiRequest, formatDate } from "../utils";

export default function Alerts({ role }) {
  const [alerts, setAlerts] = useState([]);
  const [telegramToken, setTelegramToken] = useState("");
  const [telegramChatId, setTelegramChatId] = useState("");
  const [smtpSender, setSmtpSender] = useState("");
  const [smtpServer, setSmtpServer] = useState("smtp.gmail.com");
  const [smtpPort, setSmtpPort] = useState("587");
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  const fetchAlerts = async () => {
    try {
      const data = await apiRequest("/api/alerts");
      setAlerts(data);
    } catch (err) {
      console.error("Alert logs pull failed", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  const handleResolveAlert = async (alertId) => {
    try {
      await apiRequest(`/api/alerts/${alertId}/resolve`, { method: "POST" });
      fetchAlerts();
    } catch (err) {
      alert("Failed to resolve: " + err.message);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (role !== "Admin") {
      setStatusMsg("🚨 Error: Only Administrators can configure notification webhooks.");
      return;
    }
    setSavingSettings(true);
    setStatusMsg("");

    try {
      const result = await apiRequest("/api/alerts/settings", {
        method: "POST",
        body: JSON.stringify({
          telegram_bot_token: telegramToken,
          telegram_chat_id: telegramChatId,
          smtp_sender: smtpSender,
          smtp_server: smtpServer,
          smtp_port: smtpPort
        })
      });
      setStatusMsg("✅ Notification channels updated successfully!");
    } catch (err) {
      setStatusMsg(`🚨 Error: ${err.message}`);
    } finally {
      setSavingSettings(false);
    }
  };

  // Badge styler
  const getSeverityStyle = (sev) => {
    const map = {
      Critical: "bg-cyber-red/10 border-cyber-red/30 text-cyber-red font-bold animate-pulse",
      High: "bg-cyber-red/10 border-cyber-red/20 text-cyber-red",
      Warning: "bg-cyber-yellow/10 border-cyber-yellow/20 text-cyber-yellow",
      Info: "bg-cyber-blue/10 border-cyber-blue/20 text-cyber-blue"
    };
    return map[sev] || map.Info;
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      
      {/* LEFT COLUMN: Channels config */}
      <div className="xl:col-span-1 glass-panel p-5 h-fit">
        <h3 className="text-sm font-bold font-mono uppercase tracking-wide mb-4 flex items-center gap-2 border-b border-cyber-border pb-3">
          <Settings className="w-4.5 h-4.5 text-cyber-blue" />
          Alert Channels Configuration
        </h3>

        {role !== "Admin" && (
          <div className="mb-4 p-3 bg-cyber-yellow/10 border border-cyber-yellow/20 rounded-lg text-cyber-yellow text-xs font-sans leading-normal">
            ⚙️ Configuration restricted. Only <strong>Admin</strong> role accounts can configure Webhook API integrations.
          </div>
        )}

        <form onSubmit={handleSaveSettings} className="space-y-4">
          {/* Telegram Settings */}
          <div>
            <span className="text-[10px] text-cyber-blue font-bold font-mono tracking-wide uppercase flex items-center gap-1 mb-2">
              <Send className="w-3 h-3" />
              Telegram Webhook Bot
            </span>
            <div className="space-y-2">
              <input
                type="text"
                placeholder="Bot Token (e.g. 123456:ABC...)"
                value={telegramToken}
                onChange={(e) => setTelegramToken(e.target.value)}
                disabled={role !== "Admin" || savingSettings}
                className="w-full text-xs font-mono glass-input"
              />
              <input
                type="text"
                placeholder="Chat ID (e.g. -10012345678)"
                value={telegramChatId}
                onChange={(e) => setTelegramChatId(e.target.value)}
                disabled={role !== "Admin" || savingSettings}
                className="w-full text-xs font-mono glass-input"
              />
            </div>
          </div>

          {/* Email Settings */}
          <div className="pt-2 border-t border-cyber-border/40">
            <span className="text-[10px] text-cyber-purple font-bold font-mono tracking-wide uppercase flex items-center gap-1 mb-2">
              <Mail className="w-3 h-3" />
              SMTP Email Notifications
            </span>
            <div className="space-y-2">
              <input
                type="email"
                placeholder="Sender Email Address"
                value={smtpSender}
                onChange={(e) => setSmtpSender(e.target.value)}
                disabled={role !== "Admin" || savingSettings}
                className="w-full text-xs font-mono glass-input"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Host"
                  value={smtpServer}
                  onChange={(e) => setSmtpServer(e.target.value)}
                  disabled={role !== "Admin" || savingSettings}
                  className="col-span-2 text-xs font-mono glass-input"
                />
                <input
                  type="text"
                  placeholder="Port"
                  value={smtpPort}
                  onChange={(e) => setSmtpPort(e.target.value)}
                  disabled={role !== "Admin" || savingSettings}
                  className="col-span-1 text-xs font-mono glass-input"
                />
              </div>
            </div>
          </div>

          {statusMsg && (
            <div className="p-2.5 bg-slate-950 border border-cyber-border rounded text-[11px] font-mono leading-normal">
              {statusMsg}
            </div>
          )}

          {role === "Admin" && (
            <button
              type="submit"
              disabled={savingSettings}
              className="w-full mt-4 py-2.5 bg-gradient-to-r from-cyber-blue to-cyan-500 hover:from-cyan-400 hover:to-cyber-blue text-slate-900 font-bold rounded-lg shadow-glow-blue transition-all duration-200 text-xs font-mono"
            >
              {savingSettings ? "Updating Configs..." : "Save Configuration"}
            </button>
          )}
        </form>
      </div>

      {/* RIGHT COLUMN: Incidents logs */}
      <div className="xl:col-span-2 glass-panel p-5 min-h-[400px] flex flex-col">
        <h3 className="text-sm font-bold font-mono uppercase tracking-wide mb-4 flex items-center gap-2 border-b border-cyber-border pb-3">
          <BellRing className="w-4.5 h-4.5 text-cyber-yellow" />
          Global Incidents Ledger
        </h3>

        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <span className="w-6 h-6 border-2 border-cyber-blue border-t-transparent rounded-full animate-spin"></span>
          </div>
        ) : alerts.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-cyber-grey">
            <CheckCircle className="w-8 h-8 text-cyber-green mb-2" />
            <p className="text-xs font-mono">No alert logs present.</p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {alerts.map((a) => (
              <div
                key={a.id}
                className={`p-3.5 border rounded-lg bg-slate-950/60 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-200 ${
                  a.resolved ? "border-cyber-border/40 opacity-60" : "border-slate-800 hover:border-slate-700"
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                    a.resolved ? "bg-cyber-grey" :
                    a.severity === "Critical" ? "bg-cyber-red animate-pulse" :
                    a.severity === "High" ? "bg-cyber-red" : "bg-cyber-yellow"
                  }`}></span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-bold bg-slate-900 border border-cyber-border px-1.5 py-0.5 rounded text-cyber-blue">
                        {a.source}
                      </span>
                      <span className="text-[9px] font-mono text-cyber-grey">
                        {formatDate(a.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-200 font-sans mt-1.5 leading-relaxed">
                      {a.message}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  <span className={`px-2 py-0.5 border text-[9px] font-mono rounded ${getSeverityStyle(a.severity)}`}>
                    {a.severity}
                  </span>
                  {!a.resolved ? (
                    role !== "Viewer" && (
                      <button
                        onClick={() => handleResolveAlert(a.id)}
                        className="px-3 py-1 bg-cyber-green/10 border border-cyber-green/30 text-cyber-green hover:bg-cyber-green hover:text-slate-900 text-[10px] font-mono rounded transition-all duration-200"
                      >
                        Resolve
                      </button>
                    )
                  ) : (
                    <span className="text-[10px] text-cyber-green font-mono flex items-center gap-0.5">
                      <CheckCircle className="w-3.5 h-3.5" /> Resolved
                    </span>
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
