import React, { useState } from "react";
import { Lock, User, Terminal, Cpu } from "lucide-react";
import { apiRequest, auth } from "../utils";

export default function Login({ onLoginSuccess }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      setError("Please fill in all fields.");
      return;
    }
    setError("");
    setLoading(true);

    try {
      const data = await apiRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password })
      });
      
      auth.setToken(data.access_token);
      auth.setRole(data.role);
      auth.setUsername(data.username);
      onLoginSuccess();
    } catch (err) {
      setError(err.message || "Invalid username or password.");
    } finally {
      setLoading(false);
    }
  };

  const handleShortcutLogin = (roleName) => {
    setUsername(roleName);
    setPassword(`${roleName}123`);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-cyber-bg relative p-4">
      {/* Background glowing decorations */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-cyber-blue opacity-10 rounded-full blur-3xl"></div>
      <div className="absolute bottom-1/4 right-1/4 w-72 h-72 bg-cyber-purple opacity-10 rounded-full blur-3xl"></div>

      <div className="w-full max-w-md glass-panel p-8 relative overflow-hidden border border-cyber-border/40">
        {/* Cyber line decorations */}
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyber-blue to-transparent"></div>
        
        {/* Logo and Headings */}
        <div className="flex flex-col items-center mb-8">
          <div className="p-3 bg-cyber-blue/10 border border-cyber-blue rounded-lg shadow-glow-blue mb-3 text-cyber-blue animate-pulse-glow">
            <Cpu className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold font-sans tracking-wide bg-gradient-to-r from-white via-cyber-blue to-cyan-300 bg-clip-text text-transparent">
            DEVOPSGPT
          </h1>
          <p className="text-xs text-cyber-grey mt-1 uppercase tracking-widest">
            AI Powered DevOps Copilot
          </p>
        </div>

        {/* Error panel */}
        {error && (
          <div className="mb-6 p-3 bg-cyber-red/10 border border-cyber-red/30 text-cyber-red text-sm rounded-lg flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyber-red animate-pulse"></span>
            {error}
          </div>
        )}

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs text-slate-300 mb-2 font-mono uppercase tracking-wide">
              Username
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-cyber-grey">
                <User className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-10 glass-input"
                placeholder="Enter username"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-2 font-mono uppercase tracking-wide">
              Password
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-cyber-grey">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 glass-input"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-6 py-2.5 bg-gradient-to-r from-cyber-blue to-cyan-500 hover:from-cyan-400 hover:to-cyber-blue text-slate-900 font-bold rounded-lg shadow-glow-blue transition-all duration-300 flex items-center justify-center gap-2"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <>
                <Terminal className="w-4 h-4" />
                Initialize Copilot
              </>
            )}
          </button>
        </form>

        {/* Demo Fast Logins */}
        <div className="mt-8 pt-6 border-t border-cyber-border">
          <p className="text-xs text-center text-cyber-grey mb-3 font-mono uppercase tracking-wider">
            Fast Login (Quick Demo)
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => handleShortcutLogin("admin")}
              className="py-1.5 px-2 bg-slate-900/60 border border-cyber-border hover:border-cyber-purple text-cyber-purple rounded text-xs transition-all duration-200"
            >
              Admin
            </button>
            <button
              onClick={() => handleShortcutLogin("operator")}
              className="py-1.5 px-2 bg-slate-900/60 border border-cyber-border hover:border-cyber-blue text-cyber-blue rounded text-xs transition-all duration-200"
            >
              Operator
            </button>
            <button
              onClick={() => handleShortcutLogin("viewer")}
              className="py-1.5 px-2 bg-slate-900/60 border border-cyber-border hover:border-cyber-green text-cyber-green rounded text-xs transition-all duration-200"
            >
              Viewer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
