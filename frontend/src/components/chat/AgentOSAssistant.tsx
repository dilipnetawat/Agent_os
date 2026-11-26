import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  MessageSquare,
  X,
  Send,
  Sparkles,
  RotateCcw,
  Bot,
  User,
  ArrowRight,
  ExternalLink,
  ChevronDown,
  HelpCircle,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { api } from "../../services/api";
import { ChatMessage } from "../../types";

const INITIAL_SUGGESTIONS = [
  "What is AgentOS?",
  "How do I start a task?",
  "Where are my results?",
  "Explain the AI agents",
];

export function AgentOSAssistant() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    return [
      {
        id: "init-1",
        role: "assistant",
        content:
          "Hi! I'm your **AgentOS Assistant**.\n\nI can explain how AgentOS works, help you create objectives, guide you through your deliverables, and answer questions about features.",
        timestamp: new Date().toISOString(),
        suggested_questions: INITIAL_SUGGESTIONS,
      },
    ];
  });
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, loading]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  const handleSend = async (textToSend?: string) => {
    const query = (textToSend || input).trim();
    if (!query || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: query,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const historyPayload = messages.map((m) => ({ role: m.role, content: m.content }));
      const res = await api.chatWithAssistant(query, historyPayload);

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: "assistant",
        content: res.reply,
        timestamp: new Date().toISOString(),
        suggested_questions: res.suggested_questions || [],
        action_url: res.action_url,
        action_label: res.action_label,
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: "assistant",
        content:
          "I encountered an error retrieving that information. Please try asking again or refer to the **Help & Guide** page.",
        timestamp: new Date().toISOString(),
        suggested_questions: ["What is AgentOS?", "How do I create a task?"],
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClear = () => {
    setMessages([
      {
        id: `init-${Date.now()}`,
        role: "assistant",
        content:
          "Conversation cleared. How else can I help you with AgentOS today?",
        timestamp: new Date().toISOString(),
        suggested_questions: INITIAL_SUGGESTIONS,
      },
    ]);
  };

  // Helper to render basic markdown formatting cleanly
  const renderFormatted = (text: string) => {
    const lines = text.split("\n");
    return lines.map((line, idx) => {
      // Bold handling
      let formatted = line;
      // List item
      if (formatted.startsWith("- ") || formatted.startsWith("* ")) {
        return (
          <li key={idx} className="ml-4 list-disc text-text-secondary text-xs leading-relaxed my-0.5">
            <span dangerouslySetInnerHTML={{ __html: parseInline(formatted.slice(2)) }} />
          </li>
        );
      }
      if (/^\d+\.\s/.test(formatted)) {
        return (
          <li key={idx} className="ml-4 list-decimal text-text-secondary text-xs leading-relaxed my-0.5">
            <span dangerouslySetInnerHTML={{ __html: parseInline(formatted.replace(/^\d+\.\s/, "")) }} />
          </li>
        );
      }
      if (formatted.startsWith("### ")) {
        return <h4 key={idx} className="text-xs font-bold text-white mt-2 mb-1">{formatted.slice(4)}</h4>;
      }
      if (formatted.startsWith("## ")) {
        return <h3 key={idx} className="text-sm font-bold text-white mt-2 mb-1">{formatted.slice(3)}</h3>;
      }
      if (formatted.startsWith("# ")) {
        return <h2 key={idx} className="text-sm font-extrabold text-white mt-2 mb-1">{formatted.slice(2)}</h2>;
      }
      if (!formatted.trim()) {
        return <div key={idx} className="h-1.5" />;
      }
      return (
        <p
          key={idx}
          className="text-xs text-text-secondary leading-relaxed my-1"
          dangerouslySetInnerHTML={{ __html: parseInline(formatted) }}
        />
      );
    });
  };

  const parseInline = (str: string) => {
    return str
      .replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em class="text-text-primary">$1</em>')
      .replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 rounded bg-surface-elevated text-accent font-mono text-[11px]">$1</code>');
  };

  return (
    <>
      {/* FLOATING LAUNCH BUTTON (When Chat Window is Closed) */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-5 right-5 z-40 group flex items-center gap-2.5 px-4 py-3 rounded-full bg-accent hover:bg-accent-hover text-white shadow-command transition-all duration-200 transform hover:scale-105 active:scale-95 border border-accent-subtle/30"
          title="Ask AgentOS Assistant"
          aria-label="Open AgentOS Assistant"
        >
          <div className="relative">
            <Bot className="w-5 h-5 text-white" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-background animate-pulse" />
          </div>
          <span className="text-xs font-semibold tracking-wide">Ask AgentOS</span>
        </button>
      )}

      {/* CHAT WINDOW (MODAL / DRAWER) */}
      {isOpen && (
        <div
          className={`fixed z-50 transition-all duration-200 flex flex-col ${
            isExpanded
              ? "bottom-4 right-4 left-4 sm:left-auto sm:w-[540px] h-[85vh] max-h-[720px]"
              : "bottom-5 right-5 w-[92vw] sm:w-[410px] h-[580px] max-h-[85vh]"
          } rounded-2xl border border-border bg-surface-card shadow-2xl overflow-hidden`}
        >
          {/* HEADER */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border-subtle bg-surface-elevated/70 backdrop-blur-md">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-accent/15 border border-accent/20 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-accent" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-white truncate">AgentOS Assistant</h3>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full bg-emerald-500/10 text-emerald-400 font-mono text-[9px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    ONLINE
                  </span>
                </div>
                <p className="text-[10px] text-text-muted truncate">Ask anything about AgentOS</p>
              </div>
            </div>

            <div className="flex items-center gap-1 text-text-muted">
              <button
                onClick={handleClear}
                className="p-1.5 rounded-lg hover:bg-surface-elevated hover:text-white transition-colors"
                title="Clear conversation"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-1.5 rounded-lg hover:bg-surface-elevated hover:text-white transition-colors hidden sm:block"
                title={isExpanded ? "Collapse" : "Expand"}
              >
                {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg hover:bg-surface-elevated hover:text-white transition-colors"
                title="Close assistant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* MESSAGES BODY */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.role === "assistant" && (
                  <div className="w-6 h-6 rounded-lg bg-accent/15 border border-accent/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-3.5 h-3.5 text-accent" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 ${
                    msg.role === "user"
                      ? "bg-accent text-white rounded-br-xs shadow-md"
                      : "bg-surface-elevated/90 border border-border-subtle rounded-tl-xs shadow-sm"
                  }`}
                >
                  {msg.role === "user" ? (
                    <p className="text-xs text-white leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <div>
                      {renderFormatted(msg.content)}

                      {/* Interactive Action Button if provided */}
                      {msg.action_url && (
                        <div className="mt-3 pt-2 border-t border-border-subtle">
                          <Link
                            to={msg.action_url}
                            onClick={() => setIsOpen(false)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent text-white text-xs font-medium hover:bg-accent-hover transition-colors shadow-sm"
                          >
                            <span>{msg.action_label || "View Details"}</span>
                            <ArrowRight className="w-3 h-3" />
                          </Link>
                        </div>
                      )}

                      {/* Follow-up question chips */}
                      {msg.suggested_questions && msg.suggested_questions.length > 0 && (
                        <div className="mt-3 pt-2 border-t border-border-subtle/60 flex flex-wrap gap-1.5">
                          {msg.suggested_questions.map((q, qIdx) => (
                            <button
                              key={qIdx}
                              onClick={() => handleSend(q)}
                              className="text-[11px] px-2.5 py-1 rounded-full bg-background-subtle hover:bg-surface-elevated border border-border hover:border-accent text-text-secondary hover:text-white transition-all text-left"
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {msg.role === "user" && (
                  <div className="w-6 h-6 rounded-lg bg-surface-elevated border border-border flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-3.5 h-3.5 text-text-secondary" />
                  </div>
                )}
              </div>
            ))}

            {/* Loading / Typing indicator */}
            {loading && (
              <div className="flex gap-2.5 items-center">
                <div className="w-6 h-6 rounded-lg bg-accent/15 border border-accent/20 flex items-center justify-center shrink-0">
                  <Bot className="w-3.5 h-3.5 text-accent" />
                </div>
                <div className="px-3.5 py-2.5 rounded-2xl bg-surface-elevated/90 border border-border-subtle rounded-tl-xs flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-accent animate-bounce [animation-delay:0.2s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-accent animate-bounce [animation-delay:0.4s]" />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* INPUT FORM */}
          <div className="p-3 border-t border-border-subtle bg-surface-elevated/40">
            <div className="relative flex items-center gap-1.5 bg-background p-1.5 rounded-xl border border-border focus-within:border-accent focus-within:ring-1 focus-within:ring-accent transition-all">
              <input
                ref={inputRef}
                type="text"
                placeholder="Ask about AgentOS, tasks, agents..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
                className="flex-1 bg-transparent px-2.5 text-xs text-white placeholder-text-muted outline-none disabled:opacity-50"
              />
              <button
                onClick={() => handleSend()}
                disabled={!input.trim() || loading}
                className="w-8 h-8 rounded-lg bg-accent hover:bg-accent-hover disabled:bg-surface-elevated disabled:text-text-muted text-white flex items-center justify-center transition-colors shrink-0"
                title="Send question"
                aria-label="Send"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center justify-between px-1 mt-1.5 text-[10px] text-text-muted">
              <span>Press Enter to send</span>
              <span className="hover:text-accent cursor-pointer" onClick={() => handleSend("What can AgentOS do?")}>
                Quick Help
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
