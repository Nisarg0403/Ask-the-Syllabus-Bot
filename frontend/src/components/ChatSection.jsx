import React, { useState, useRef } from "react";
import { FileText, ChevronRight, ChevronDown, CheckCircle2, AlertCircle, UploadCloud, Loader2, Sparkles, Cpu, SlidersHorizontal } from "lucide-react";
import ResponseRenderer from "./ResponseRenderer";
import MessageActions from "./MessageActions";
import ChatInput from "./ChatInput";
import ModelSelector from "./ModelSelector";

export default function ChatSection({
  messages,
  selectedModel,
  setSelectedModel,
  localModels = [],
  ollamaOnline = false,
  provider = "ollama",
  setProvider,
  apiKey = "",
  setApiKey,
  baseUrl = "",
  setBaseUrl,
  onFetchModels,
  fetchingModels = false,
  fetchError = "",
  openSettings,
  streaming,
  inputText,
  setInputText,
  handleSendMessage,
  onStopGeneration,
  handleKeyPress,
  clickSuggestedPrompt,
  followupSuggestions = [],
  chatEndRef,
  indexedDocsCount,
  indexedDocs = [],
  targetDocument = "",
  setTargetDocument,
  onFeedback,
  openKnowledgeBase
}) {
  const [showModelPopover, setShowModelPopover] = useState(false);
  const [openSourcesMap, setOpenSourcesMap] = useState({});
  const detailsRefs = useRef({});

  React.useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  // Handle clicking an inline citation badge to open RAG sources drawer
  const handleCitationClick = (messageIndex, citationLabel) => {
    setOpenSourcesMap((prev) => ({
      ...prev,
      [messageIndex]: true
    }));

    setTimeout(() => {
      const detailsEl = detailsRefs.current[messageIndex];
      if (detailsEl) {
        detailsEl.open = true;
        detailsEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }, 100);
  };

  const handleRegenerate = (index) => {
    // Find preceding user message
    let lastUserQuery = "";
    for (let i = index - 1; i >= 0; i--) {
      if (messages[i].sender === "user") {
        lastUserQuery = messages[i].text;
        break;
      }
    }
    if (lastUserQuery && !streaming) {
      handleSendMessage(lastUserQuery);
    }
  };

  return (
    <section className="w-full h-full bg-background flex flex-col relative">
      
      {/* Chat Pane Header */}
      <div className="h-16 border-b border-border px-6 flex items-center justify-between z-20 w-full bg-background/95 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            onClick={openKnowledgeBase}
            className="flex items-center gap-2 hover:bg-surface-variant px-3 py-1.5 rounded-lg transition-colors border border-transparent hover:border-border"
          >
            <span className="font-sans text-sm font-semibold text-on-surface">
              Knowledge Base
            </span>
            <span className="text-[10.5px] font-mono bg-primary/10 text-primary px-2 py-0.5 rounded-full border border-primary/20 font-semibold">
              {indexedDocsCount} Docs
            </span>
          </button>

          {indexedDocs.length > 0 && setTargetDocument && (
            <select
              value={targetDocument}
              onChange={(e) => setTargetDocument(e.target.value)}
              title="Scope answers to a specific document"
              className="bg-surface-variant text-xs font-medium text-on-surface px-2.5 py-1.5 rounded-lg border border-border focus:outline-none focus:border-primary max-w-[200px]"
            >
              <option value="">Scope: All Docs (Auto)</option>
              {indexedDocs.map((d) => (
                <option key={d.filename} value={d.filename}>
                  {d.filename}
                </option>
              ))}
            </select>
          )}
        </div>
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowModelPopover(!showModelPopover)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container hover:bg-surface-variant border border-border/80 shadow-xs transition-colors"
            title="Configure Model & Provider"
          >
            <span className={`h-2 w-2 rounded-full ${ollamaOnline || selectedModel ? "bg-emerald-500 animate-pulse-dot" : "bg-amber-500"}`}></span>
            <Cpu className="w-3.5 h-3.5 text-primary" />
            <span className="text-xs font-sans font-semibold text-on-surface max-w-[200px] truncate">
              {selectedModel || "Configure Model"}
            </span>
            <ChevronDown className={`w-3.5 h-3.5 text-on-surface-variant transition-transform ${showModelPopover ? "rotate-180" : ""}`} />
          </button>

          {showModelPopover && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowModelPopover(false)}
              />
              <div className="absolute right-0 top-full mt-2 w-80 bg-card border border-border rounded-2xl shadow-2xl p-4 z-50 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-border/60 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                    Model & API Settings
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-primary/10 text-primary uppercase">
                    {provider}
                  </span>
                </div>

                <ModelSelector
                  models={localModels}
                  selectedModel={selectedModel}
                  setSelectedModel={setSelectedModel}
                  online={ollamaOnline}
                  provider={provider}
                  setProvider={setProvider}
                  apiKey={apiKey}
                  setApiKey={setApiKey}
                  baseUrl={baseUrl}
                  setBaseUrl={setBaseUrl}
                  onFetchModels={onFetchModels}
                  fetchingModels={fetchingModels}
                  fetchError={fetchError}
                />

                {openSettings && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowModelPopover(false);
                      openSettings();
                    }}
                    className="w-full py-2 px-3 bg-surface-variant hover:bg-outline-variant text-on-surface rounded-lg font-medium text-xs flex items-center justify-center gap-2 transition-colors border border-border/60"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
                    <span>RAG Parameters</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Chat Thread Messages */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 pt-8 pb-6 flex flex-col gap-8 custom-scrollbar">
        {messages.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center max-w-2xl mx-auto w-full text-center mt-[-6vh]">
            <div className="w-16 h-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mb-6 shadow-sm border border-primary/20">
              <Sparkles className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-3xl font-sans font-bold text-on-surface mb-3 tracking-tight">
              Ask-the-Syllabus Bot
            </h1>
            <p className="text-on-surface-variant mb-8 max-w-md mx-auto text-sm leading-relaxed font-sans">
              Your AI assistant for syllabus and course materials. Upload your course PDFs and ask questions grounded in your academic documents.
            </p>
            {indexedDocsCount === 0 && (
              <button
                onClick={openKnowledgeBase}
                className="px-6 py-3 bg-primary text-white rounded-xl font-medium shadow-md hover:bg-primary-hover transition-colors flex items-center gap-2"
              >
                <UploadCloud className="w-4.5 h-4.5" />
                <span>Upload Course Documents</span>
              </button>
            )}
          </div>
        ) : (
          <div className="max-w-[840px] w-full mx-auto flex flex-col gap-8">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`flex gap-4 ${msg.sender === "user" ? "justify-end" : "justify-start"} w-full`}
              >
                {/* Bot Avatar */}
                {msg.sender === "bot" && (
                  <div className="h-8 w-8 rounded-full flex items-center justify-center shrink-0 mt-1 bg-primary/10 border border-primary/25 shadow-xs">
                    <span className="font-sans text-xs font-bold text-primary">SB</span>
                  </div>
                )}

                {/* Message Bubble Container */}
                <div
                  className={`flex flex-col gap-2 ${
                    msg.sender === "user" ? "items-end max-w-[85%]" : "items-start w-full"
                  }`}
                >
                  {msg.sender === "user" ? (
                    <div className="bg-surface-variant text-on-surface px-5 py-3.5 rounded-2xl rounded-tr-sm text-[15px] shadow-xs border border-border/50">
                      <div className="font-sans leading-relaxed whitespace-pre-wrap">
                        {msg.text}
                      </div>
                    </div>
                  ) : (
                    <div className="w-full bg-card/60 border border-border/40 p-5 rounded-2xl shadow-xs">
                      
                      {/* Thinking Loader indicator before first token arrives */}
                      {msg.isStreaming && !msg.text && (
                        <div className="flex items-center gap-3 py-3 px-4 bg-surface-container/70 rounded-xl border border-border text-on-surface-variant text-sm">
                          <Loader2 className="w-4 h-4 text-primary animate-spin" />
                          <span className="font-medium text-xs text-on-surface-variant font-sans">
                            Thinking and retrieving syllabus context...
                          </span>
                          <div className="flex gap-1 items-center ml-2">
                            <div className="w-1.5 h-1.5 bg-primary/80 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></div>
                            <div className="w-1.5 h-1.5 bg-primary/80 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></div>
                            <div className="w-1.5 h-1.5 bg-primary/80 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></div>
                          </div>
                        </div>
                      )}

                      {/* Rich Markdown Response Renderer */}
                      {msg.text && (
                        <div>
                          <ResponseRenderer
                            text={msg.text}
                            isStreaming={msg.isStreaming}
                            onCitationClick={(label) => handleCitationClick(index, label)}
                          />

                          {/* Real-time typing / streaming indicator */}
                          {msg.isStreaming && (
                            <div className="flex items-center gap-2 mt-4 pt-2 text-xs text-primary font-medium border-t border-border/30">
                              <span className="h-2 w-2 rounded-full bg-primary animate-ping"></span>
                              <span>Generating answer...</span>
                              <div className="flex gap-1 items-center ml-1">
                                <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></div>
                                <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></div>
                                <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></div>
                              </div>
                            </div>
                          )}

                          {/* Completed Message Actions Toolbar */}
                          {!msg.isStreaming && !msg.isError && (
                            <MessageActions
                              msg={msg}
                              selectedModel={selectedModel}
                              onRegenerate={() => handleRegenerate(index)}
                              onFeedback={(rating) => onFeedback && onFeedback(index, rating)}
                            />
                          )}
                        </div>
                      )}

                      {/* Expandable Grounded RAG Details / Sources */}
                      {!msg.isStreaming && !msg.isError && msg.sources && msg.sources.length > 0 && (
                        <details
                          ref={(el) => (detailsRefs.current[index] = el)}
                          className="mt-4 group bg-surface-container/60 rounded-xl border border-border overflow-hidden shadow-xs transition-all"
                        >
                          <summary className="px-4 py-2.5 text-xs font-semibold text-on-surface-variant cursor-pointer flex items-center justify-between hover:bg-surface-variant transition-colors outline-none select-none">
                            <div className="flex items-center gap-2">
                              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                              <span>Grounded in {msg.sources.length} retrieved sources</span>
                            </div>
                            <ChevronRight className="w-4 h-4 transition-transform group-open:rotate-90 text-on-surface-variant" />
                          </summary>
                          <div className="p-4 border-t border-border bg-background flex flex-col gap-3">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-[10.5px] uppercase font-bold text-on-surface-variant tracking-wider font-sans">
                                RAG Citation Evidence
                              </span>
                              {msg.responseTime && (
                                <span className="text-[10px] font-mono bg-surface-variant px-1.5 py-0.5 rounded text-on-surface-variant">
                                  {msg.responseTime}
                                </span>
                              )}
                            </div>
                            <div className="grid grid-cols-1 gap-3 max-h-64 overflow-y-auto custom-scrollbar pr-2">
                              {msg.sources.map((src, srcIdx) => (
                                <div
                                  key={srcIdx}
                                  className="p-3.5 rounded-xl bg-surface-container/80 border border-border/80 text-xs"
                                >
                                  <div className="flex justify-between items-center mb-2">
                                    <span className="font-semibold text-primary flex items-center gap-1.5">
                                      <FileText className="w-3.5 h-3.5 shrink-0" />
                                      <span className="truncate max-w-[220px]">{src.source}</span>
                                    </span>
                                    <span className="bg-primary/10 text-primary px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold border border-primary/20">
                                      Page {src.page}
                                    </span>
                                  </div>
                                  <p className="text-on-surface-variant font-serif leading-relaxed line-clamp-4 hover:line-clamp-none transition-all text-[13px]">
                                    "{src.content}"
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </details>
                      )}

                      {/* Out of Knowledge Base Fallback Callout */}
                      {!msg.isStreaming && !msg.isError && msg.text && (!msg.sources || msg.sources.length === 0) && (
                        <div className="mt-4 flex items-start gap-2.5 p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                          <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                          <div>
                            <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 block mb-0.5">
                              Out of Knowledge Base
                            </span>
                            <span className="text-[11.5px] text-amber-700/80 dark:text-amber-300/80 leading-tight block font-sans">
                              I couldn't find enough information in your uploaded documents to fully ground this answer.
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Ephemeral Related Follow-up Questions (only on latest bot message, cleared when user types) */}
                      {!msg.isStreaming &&
                        !msg.isError &&
                        index === messages.length - 1 &&
                        !streaming &&
                        followupSuggestions.length > 0 && (
                          <div className="mt-4 pt-3 border-t border-border/50 flex flex-col gap-2">
                            <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-primary" />
                              <span>Related Follow-up Questions</span>
                            </span>
                            <div className="flex flex-wrap gap-2">
                              {followupSuggestions.map((q, qIdx) => (
                                <button
                                  key={qIdx}
                                  onClick={() => clickSuggestedPrompt(q)}
                                  className="text-left px-3 py-1.5 text-xs rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/15 text-primary font-medium transition-colors"
                                >
                                  {q}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      <ChatInput
        inputText={inputText}
        setInputText={setInputText}
        handleSendMessage={handleSendMessage}
        onStopGeneration={onStopGeneration}
        handleKeyPress={handleKeyPress}
        streaming={streaming}
        clickSuggestedPrompt={clickSuggestedPrompt}
        hasMessages={messages.length > 0}
      />

    </section>
  );
}
