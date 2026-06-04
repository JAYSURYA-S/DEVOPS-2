import React, { useEffect, useRef, useState } from "react";
import { Send, Cpu, Trash2, Code, Terminal, Compass, Sparkles } from "lucide-react";
import { apiRequest } from "../utils";

export default function AIChat({ role, preseededChatPrompt, setPreseededChatPrompt }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const chatEndRef = useRef(null);

  const fetchChatHistory = async () => {
    setLoadingHistory(true);
    try {
      const data = await apiRequest("/api/chat/history");
      setMessages(data);
    } catch (err) {
      console.error("Failed to fetch chat history", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchChatHistory();
  }, []);

  // Handle preseeded prompt from Logs/Security pages
  useEffect(() => {
    if (preseededChatPrompt) {
      setInput(preseededChatPrompt);
      // Clear parent state so it doesn't re-trigger
      setPreseededChatPrompt("");
    }
  }, [preseededChatPrompt]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (textToSend) => {
    const text = textToSend || input;
    if (!text.trim()) return;

    if (!textToSend) setInput("");
    setSending(true);

    // Optimistically add user message to list
    const tempUserMsg = {
      id: Date.now(),
      username: "You",
      sender: "user",
      message: text,
      created_at: new Date().toISOString()
    };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
      const result = await apiRequest("/api/chat/ask", {
        method: "POST",
        body: JSON.stringify({ message: text })
      });
      // Replace optimistic message list with real db save
      fetchChatHistory();
    } catch (err) {
      const errorMsg = {
        id: Date.now() + 1,
        username: "System",
        sender: "bot",
        message: `🚨 **Error calling Copilot Service:** ${err.message}`,
        created_at: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setSending(false);
    }
  };

  const handleClearHistory = async () => {
    if (!window.confirm("Are you sure you want to clear chat history?")) return;
    try {
      await apiRequest("/api/chat/clear", { method: "POST" });
      setMessages([]);
    } catch (err) {
      alert("Failed to clear chat: " + err.message);
    }
  };

  const suggestions = [
    { title: "Explain Docker Error 137", prompt: "Explain why a Docker container exits with code 137 (OOM) and how I can troubleshoot and resolve it." },
    { title: "K8s CrashLoopBackOff Guide", prompt: "My pod is stuck in CrashLoopBackOff status in my Kubernetes namespace. Give me a step-by-step diagnostic plan." },
    { title: "CI/CD Pipeline Optimizations", prompt: "How can I resolve dependency installation memory issues in GitHub Actions pipelines?" },
    { title: "Docker Container Security", prompt: "Show me the best practices for hardening a Node.js Dockerfile, including running as a non-root user." }
  ];

  // Helper Markdown parser (safe bold, list, code block syntax)
  const parseMarkdown = (text) => {
    if (!text) return "";
    const lines = text.split("\n");
    let inCodeBlock = false;
    let codeContent = [];
    
    return lines.map((line, idx) => {
      // Toggle Code Blocks
      if (line.trim().startsWith("```")) {
        if (inCodeBlock) {
          inCodeBlock = false;
          const renderedCode = codeContent.join("\n");
          codeContent = [];
          return (
            <div key={idx} className="cyber-terminal my-2 relative group font-mono text-xs text-green-400">
              <span className="absolute top-2 right-2 text-[10px] text-cyber-grey uppercase font-mono tracking-wider select-none">CODE BLOCK</span>
              <pre className="whitespace-pre">{renderedCode}</pre>
            </div>
          );
        } else {
          inCodeBlock = true;
          return null;
        }
      }

      if (inCodeBlock) {
        codeContent.push(line);
        return null;
      }

      // Handle Headers
      if (line.startsWith("### ")) {
        return <h4 key={idx} className="text-sm font-bold font-mono text-cyber-blue mt-4 mb-2 uppercase tracking-wide">{line.replace("### ", "")}</h4>;
      }
      if (line.startsWith("#### ")) {
        return <h5 key={idx} className="text-xs font-bold font-mono text-slate-200 mt-3 mb-1.5">{line.replace("#### ", "")}</h5>;
      }

      // Handle Lists
      if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
        const textOnly = line.trim().substring(2);
        return (
          <ul key={idx} className="list-disc list-inside ml-4 text-xs space-y-1 my-1 text-slate-300">
            <li>{renderInlineStyles(textOnly)}</li>
          </ul>
        );
      }

      // Handle normal line with inline styles
      if (line.trim() === "") return <div key={idx} className="h-2"></div>;

      return <p key={idx} className="text-xs text-slate-300 leading-relaxed my-1.5">{renderInlineStyles(line)}</p>;
    }).filter(el => el !== null);
  };

  const renderInlineStyles = (text) => {
    // Basic bold parsing: **text**
    const parts = text.split(/\*\*(.*?)\*\*/g);
    return parts.map((part, idx) => {
      if (idx % 2 === 1) {
        return <strong key={idx} className="text-cyber-blue font-semibold">{part}</strong>;
      }
      // Inline backticks parsing: `code`
      const subParts = part.split(/`(.*?)`/g);
      return subParts.map((subPart, subIdx) => {
        if (subIdx % 2 === 1) {
          return <code key={subIdx} className="bg-slate-900 border border-cyber-border px-1 py-0.5 rounded text-cyber-purple font-mono text-[10px]">{subPart}</code>;
        }
        return subPart;
      });
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-140px)]">
      
      {/* SUGGESTIONS SIDE PANEL */}
      <div className="lg:col-span-1 glass-panel p-5 flex flex-col justify-between hidden lg:flex">
        <div>
          <h3 className="text-sm font-bold font-mono uppercase tracking-wide mb-4 flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-cyber-blue" />
            Quick Prompts
          </h3>
          <p className="text-xs text-cyber-grey mb-4 leading-relaxed">
            Select an operational category to initialize the Copilot troubleshooting workspace:
          </p>
          <div className="space-y-3">
            {suggestions.map((s, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(s.prompt)}
                disabled={sending}
                className="w-full text-left p-3 bg-slate-900/60 border border-cyber-border hover:border-cyber-blue rounded-lg text-xs font-mono transition-all duration-200 text-slate-300 hover:text-slate-100 flex flex-col gap-1 hover:shadow-glow-blue/10"
              >
                <span className="text-[10px] text-cyber-blue font-bold tracking-wide uppercase">Topic 0{idx+1}</span>
                {s.title}
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-cyber-border pt-4 mt-4 text-xs text-cyber-grey font-mono flex items-center gap-1.5 justify-center">
          <Sparkles className="w-3.5 h-3.5 text-cyber-yellow" />
          LLM AI Agent Fallback Active
        </div>
      </div>

      {/* CHAT INTERACTIVE VIEWPORT */}
      <div className="lg:col-span-3 glass-panel p-5 flex flex-col h-full">
        
        {/* Chat header */}
        <div className="flex justify-between items-center border-b border-cyber-border pb-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-cyber-blue/10 border border-cyber-blue rounded text-cyber-blue">
              <Cpu className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-bold font-mono">DevOpsGPT Copilot</h3>
              <p className="text-[10px] text-cyber-grey">Interactive diagnosis & architecture advice</p>
            </div>
          </div>
          {role !== "Viewer" && messages.length > 0 && (
            <button
              onClick={handleClearHistory}
              className="p-1.5 border border-cyber-red/20 text-cyber-red bg-cyber-red/10 rounded hover:bg-cyber-red hover:text-slate-900 transition-colors"
              title="Clear transcript"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Messaging Logs scroll window */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4 scrollbar-thin">
          {loadingHistory ? (
            <div className="h-full flex items-center justify-center">
              <span className="w-8 h-8 border-2 border-cyber-blue border-t-transparent rounded-full animate-spin"></span>
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-cyber-grey text-center px-6">
              <Cpu className="w-10 h-10 mb-3 animate-pulse text-cyber-blue" />
              <h4 className="text-sm font-bold font-mono uppercase text-slate-300">Workspace Ready</h4>
              <p className="text-xs mt-1.5 max-w-sm">
                Ask how to resolve container exits, debug logs, audit Dockerfiles, or write Kubernetes YAML deployment templates.
              </p>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-3 max-w-[85%] ${
                  m.sender === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
                }`}
              >
                <div
                  className={`px-4 py-3 rounded-xl text-xs leading-relaxed ${
                    m.sender === "user"
                      ? "bg-gradient-to-r from-cyber-blue/20 to-cyan-900/30 border border-cyber-blue/30 text-slate-100"
                      : "bg-[#0b0c14] border border-cyber-border text-slate-200"
                  }`}
                >
                  <div className="flex justify-between items-center mb-1.5 opacity-60 font-mono text-[9px] uppercase tracking-wider">
                    <span>{m.username}</span>
                  </div>
                  <div className="font-sans whitespace-pre-wrap select-text">
                    {m.sender === "user" ? m.message : parseMarkdown(m.message)}
                  </div>
                </div>
              </div>
            ))
          )}
          {sending && (
            <div className="flex gap-3 max-w-[80%] mr-auto">
              <div className="px-4 py-3 rounded-xl bg-[#0b0c14] border border-cyber-border text-slate-200 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyber-blue animate-bounce" style={{ animationDelay: '0ms' }}></span>
                <span className="w-1.5 h-1.5 rounded-full bg-cyber-blue animate-bounce" style={{ animationDelay: '150ms' }}></span>
                <span className="w-1.5 h-1.5 rounded-full bg-cyber-blue animate-bounce" style={{ animationDelay: '300ms' }}></span>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input Text Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
            placeholder={role === "Viewer" ? "Viewer mode can read only..." : "Type troubleshooting query..."}
            className="flex-1 glass-input py-3"
            disabled={role === "Viewer"}
          />
          <button
            type="submit"
            disabled={sending || role === "Viewer" || !input.trim()}
            className="px-4 py-3 bg-gradient-to-r from-cyber-blue to-cyan-500 hover:from-cyan-400 hover:to-cyber-blue disabled:from-slate-900 disabled:to-slate-900 disabled:text-cyber-grey text-slate-900 rounded-lg shadow-glow-blue disabled:shadow-none transition-all duration-200 flex items-center justify-center shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

      </div>
    </div>
  );
}
