import React from "react";
import { 
  School, 
  UploadCloud, 
  Database, 
  Trash2, 
  Sun, 
  Moon,
  MessageSquarePlus,
  MessageSquare,
  BookOpen
} from "lucide-react";

export default function Sidebar({
  fileInputRef,
  handleFileUpload,
  onNewChat,
  chatSessions = [],
  activeSessionId,
  onSelectSession,
  onDeleteSession,
  dbActive,
  dbSize,
  handleResetDatabase,
  darkMode,
  setDarkMode,
  openEvaluation
}) {
  return (
    <nav className="fixed h-full w-[280px] left-0 top-0 bg-surface-container border-r border-outline-variant flex flex-col py-5 z-40 transition-colors">
      
      {/* Brand Header */}
      <div className="px-5 mb-5 flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-primary text-white flex items-center justify-center shrink-0 shadow-sm">
          <School className="w-5 h-5" />
        </div>
        <div>
          <h2 className="font-serif text-lg font-semibold text-on-surface leading-tight tracking-tight">Syllabus Bot</h2>
          <span className="text-xs text-on-surface-variant font-medium flex items-center gap-1.5 mt-0.5">
            <span className="h-2 w-2 rounded-full bg-primary/80 animate-pulse-dot"></span>
            Academic Assistant
          </span>
        </div>
      </div>

      {/* New Chat Button */}
      <div className="px-5 mb-4">
        <button 
          onClick={onNewChat}
          className="w-full py-2.5 px-4 bg-background border border-border text-on-surface rounded-xl font-medium text-sm flex items-center gap-2 hover:border-primary hover:text-primary transition-colors shadow-sm"
        >
          <MessageSquarePlus className="w-4 h-4" />
          New Chat
        </button>
      </div>

      {/* Chat History Section */}
      <div className="px-5 mb-2 flex items-center justify-between">
        <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
          Chat History
        </span>
        {chatSessions.length > 0 && (
          <span className="text-[10px] font-mono text-on-surface-variant bg-surface-variant px-1.5 py-0.5 rounded-full">
            {chatSessions.length}
          </span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-3 mb-4 custom-scrollbar">
        {chatSessions.length === 0 ? (
          <div className="px-2 py-4 text-xs text-on-surface-variant/70 text-center border border-dashed border-border/70 rounded-xl mx-2">
            No saved chats yet. Ask a question to start.
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            {chatSessions.map((s) => (
              <div
                key={s.session_id}
                onClick={() => onSelectSession && onSelectSession(s.session_id)}
                className={`group flex items-center justify-between px-3 py-2 rounded-xl text-xs cursor-pointer transition-all ${
                  activeSessionId === s.session_id
                    ? "bg-primary/10 text-primary font-semibold border border-primary/20 shadow-xs"
                    : "text-on-surface-variant hover:bg-surface-variant/80 hover:text-on-surface border border-transparent"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-75" />
                  <span className="truncate">{s.title || "Untitled Chat"}</span>
                </div>
                {onDeleteSession && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSession(s.session_id);
                    }}
                    className="opacity-0 group-hover:opacity-100 text-on-surface-variant hover:text-red-500 p-1 rounded transition-opacity shrink-0"
                    title="Delete chat"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Knowledge Base & Benchmarks */}
      <div className="px-5 mb-2 text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
        Knowledge Base
      </div>
      <div className="px-5 mb-4 flex flex-col gap-2">
        <button 
          onClick={() => fileInputRef.current?.click()}
          className="w-full py-2 px-3 bg-primary text-white rounded-lg font-medium text-sm flex items-center justify-center gap-2 hover:bg-primary-hover transition-colors shadow-sm"
        >
          <UploadCloud className="w-4 h-4" />
          Upload Document
        </button>
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileUpload} 
          accept=".pdf,.docx,.xlsx,.xls,.pptx,.md,.txt" 
          className="hidden" 
        />
        <button 
          onClick={openEvaluation}
          className="w-full py-2 px-3 bg-primary/10 text-primary border border-primary/20 rounded-lg font-medium text-xs flex items-center justify-center gap-2 hover:bg-primary/20 transition-colors"
        >
          <BookOpen className="w-3.5 h-3.5 text-primary" />
          Evaluations & Benchmarks
        </button>
      </div>

      {/* Database Status Panel */}
      <div className="px-5 pt-4 border-t border-outline-variant">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-on-surface-variant flex items-center gap-2 font-medium">
            <Database className="w-3.5 h-3.5" />
            Vector Store
          </span>
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-medium ${dbActive ? 'bg-primary/10 text-primary' : 'bg-surface-variant text-on-surface-variant'}`}>
            {dbActive ? "READY" : "EMPTY"}
          </span>
        </div>
        <div className="flex justify-between items-center text-xs text-on-surface-variant mb-3">
          <span>Storage:</span>
          <span className="font-mono text-primary font-medium">{dbSize}</span>
        </div>
        <button 
          onClick={handleResetDatabase}
          className="w-full py-1.5 text-xs border border-red-500/20 text-red-500 hover:bg-red-500/10 hover:border-red-500/40 rounded-lg transition-colors flex justify-center items-center gap-2"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear Database
        </button>
      </div>

      {/* Theme Toggle Button */}
      <div className="px-5 mt-3 flex items-center justify-between border-t border-outline-variant pt-3">
        <span className="text-xs text-on-surface-variant font-medium">Theme Mode</span>
        <button 
          onClick={() => setDarkMode(!darkMode)}
          className="p-1.5 text-on-surface-variant hover:text-primary transition-colors rounded-lg bg-surface-variant hover:bg-outline-variant"
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

    </nav>
  );
}
