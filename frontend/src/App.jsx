import React, { useState, useEffect, useRef } from "react";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import KnowledgeBase from "./components/KnowledgeBase";
import ChatSection from "./components/ChatSection";
import SettingsPanel from "./components/SettingsPanel";
import EvaluationModal from "./components/EvaluationModal";
import {
  fetchModels,
  fetchProviderModels,
  fetchDocuments,
  fetchDbStatus,
  uploadDocument,
  fetchJobStatus,
  deleteDocument,
  resetDatabase,
  querySyllabus,
  fetchChatSessions,
  fetchChatSession,
  saveChatSession,
  deleteChatSession,
  submitFeedback
} from "./services/api";

export default function App() {
  // Global configuration states
  const [provider, setProvider] = useState(() => localStorage.getItem("llm_provider") || "ollama");
  const [apiKey, setApiKey] = useState(() => localStorage.getItem("llm_api_key") || "");
  const [baseUrl, setBaseUrl] = useState(() => localStorage.getItem("llm_base_url") || "");
  const [selectedModel, setSelectedModel] = useState(() => localStorage.getItem("llm_model") || "");
  const [localModels, setLocalModels] = useState([]);
  const [ollamaOnline, setOllamaOnline] = useState(false);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [darkMode, setDarkMode] = useState(false);

  // UI States
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [showKnowledgeBase, setShowKnowledgeBase] = useState(false); // Toggle for mobile or specific view
  const [showEvaluation, setShowEvaluation] = useState(false);

  // RAG Sliders states
  const [chunkSize, setChunkSize] = useState(1024);
  const [chunkOverlap, setChunkOverlap] = useState(200);
  const [docsToRetrieve, setDocsToRetrieve] = useState(4);
  const [temperature, setTemperature] = useState(0.3);

  // Database metadata states
  const [dbActive, setDbActive] = useState(false);
  const [dbSize, setDbSize] = useState("0 MB");
  const [indexedDocs, setIndexedDocs] = useState([]);

  // Upload state
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);

  // Chat states
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [followupSuggestions, setFollowupSuggestions] = useState([]);
  const [targetDocument, setTargetDocument] = useState("");
  const [chatSessions, setChatSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(() => `chat_${Date.now()}`);

  const fileInputRef = useRef(null);
  const chatEndRef = useRef(null);
  const abortControllerRef = useRef(null);

  // Persist provider settings in localStorage
  useEffect(() => {
    localStorage.setItem("llm_provider", provider);
  }, [provider]);

  useEffect(() => {
    localStorage.setItem("llm_api_key", apiKey);
  }, [apiKey]);

  useEffect(() => {
    localStorage.setItem("llm_base_url", baseUrl);
  }, [baseUrl]);

  useEffect(() => {
    if (selectedModel) localStorage.setItem("llm_model", selectedModel);
  }, [selectedModel]);

  // Apply dark mode class
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Load system data on startup
  useEffect(() => {
    if (provider !== "ollama" && apiKey) {
      handleFetchProviderModels();
    } else {
      loadModels();
    }
    loadDocuments();
    loadDbStatus();
    loadChatSessions();
  }, []);

  const loadChatSessions = async () => {
    try {
      const data = await fetchChatSessions();
      setChatSessions(data.sessions || []);
    } catch (e) {
      console.error("Error loading chat sessions:", e);
    }
  };

  const loadModels = async () => {
    try {
      const data = await fetchModels();
      setOllamaOnline(data.online);
      setLocalModels(data.models);
      
      if (data.online && data.models.length > 0 && !selectedModel) {
        const preferred = data.models.find(m => m.includes("qwen3") || m.includes("llama3"));
        setSelectedModel(preferred || data.models[0]);
      }
    } catch (e) {
      setOllamaOnline(false);
    }
  };

  const handleFetchProviderModels = async () => {
    setFetchingModels(true);
    setFetchError("");
    try {
      const data = await fetchProviderModels({ provider, apiKey, baseUrl });
      const fetched = data.models || [];
      setOllamaOnline(Boolean(data.online));
      setLocalModels(fetched);
      if (fetched.length > 0) {
        if (!fetched.includes(selectedModel)) {
          setSelectedModel(fetched[0]);
        }
      } else {
        setSelectedModel("");
        setFetchError("No models returned for this provider.");
      }
    } catch (err) {
      setFetchError(err.message || "Failed to fetch models");
      setOllamaOnline(false);
    } finally {
      setFetchingModels(false);
    }
  };

  const handleProviderChange = (nextProvider) => {
    setProvider(nextProvider);
    setLocalModels([]);
    setSelectedModel("");
    setFetchError("");
    setOllamaOnline(false);
  };

  const handleInputChange = (val) => {
    setInputText(val);
    if (followupSuggestions.length > 0) {
      setFollowupSuggestions([]);
    }
  };

  const handleNewChat = () => {
    if (!streaming) {
      setMessages([]);
      setFollowupSuggestions([]);
      setActiveSessionId(`chat_${Date.now()}`);
    }
  };

  const handleSelectSession = async (sessionId) => {
    if (streaming) return;
    try {
      const data = await fetchChatSession(sessionId);
      setActiveSessionId(sessionId);
      setMessages(data.messages || []);
      setFollowupSuggestions([]);
    } catch (e) {
      console.error("Error loading session:", e);
    }
  };

  const handleDeleteSession = async (sessionId) => {
    try {
      await deleteChatSession(sessionId);
      if (activeSessionId === sessionId) {
        setMessages([]);
        setActiveSessionId(`chat_${Date.now()}`);
      }
      loadChatSessions();
    } catch (e) {
      console.error("Error deleting session:", e);
    }
  };

  const handleFeedback = async (msgIndex, rating) => {
    const prevUserMsg = msgIndex > 0 ? messages[msgIndex - 1]?.text || "" : "";
    try {
      await submitFeedback({
        rating,
        session_id: activeSessionId,
        message_index: msgIndex,
        query: prevUserMsg,
        model: selectedModel
      });
    } catch (e) {
      console.error("Error submitting feedback:", e);
    }
  };

  const loadDocuments = async () => {
    try {
      const data = await fetchDocuments();
      setIndexedDocs(data.documents || []);
    } catch (e) {
      console.error("Error loading documents:", e);
    }
  };

  const loadDbStatus = async () => {
    try {
      const data = await fetchDbStatus();
      setDbActive(data.active);
      setDbSize(data.size);
    } catch (e) {
      console.error("Error loading DB status:", e);
    }
  };

  const handleFileUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setUploadStatus("Uploading file...");
    setUploadProgress(20);

    try {
      setUploadProgress(30);
      setUploadStatus("Uploading and queuing document...");

      const uploadRes = await uploadDocument(files[0], chunkSize, chunkOverlap);

      if (uploadRes.job_id) {
        setUploadStatus("Extracting content and generating embeddings...");
        let finished = false;
        while (!finished) {
          await new Promise((r) => setTimeout(r, 800));
          const job = await fetchJobStatus(uploadRes.job_id);
          const pct = Math.min(95, Math.max(35, Math.round((job.progress || 0.3) * 100)));
          setUploadProgress(pct);
          if (job.status === "COMPLETED") {
            finished = true;
          } else if (job.status === "FAILED") {
            throw new Error(job.error || "Background indexing failed");
          }
        }
      }

      setUploadProgress(100);
      setUploadStatus("Document indexed successfully!");
      
      setTimeout(() => {
        setUploading(false);
        setUploadStatus("");
        setUploadProgress(0);
        loadDocuments();
        loadDbStatus();
      }, 1500);

    } catch (err) {
      setUploadStatus(`Error: ${err.message}`);
      setUploadProgress(0);
      setTimeout(() => {
        setUploading(false);
        setUploadStatus("");
      }, 4000);
    }
  };

  const handleDeleteDocument = async (filename) => {
    if (!confirm(`Are you sure you want to delete ${filename}?`)) return;
    try {
      await deleteDocument(filename);
      loadDocuments();
      loadDbStatus();
    } catch (e) {
      alert(`Error occurred deleting document: ${e.message}`);
    }
  };

  const handleResetDatabase = async () => {
    if (!confirm("Are you sure you want to completely delete your knowledge base? This will wipe all files, embeddings, and clear the chat.")) return;
    try {
      await resetDatabase();
      loadDocuments();
      loadDbStatus();
      setMessages([]);
    } catch (e) {
      alert("Error resetting database.");
    }
  };

  const handleSendMessage = async (textToSend) => {
    const text = textToSend || inputText;
    if (!text.trim() || streaming) return;

    setInputText("");
    setFollowupSuggestions([]);
    
    const userMsg = {
      sender: "user",
      text: text,
      timeString: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages(prev => [...prev, userMsg]);
    setStreaming(true);

    const botMsgPlaceholder = {
      sender: "bot",
      text: "",
      sources: [],
      responseTime: "",
      timeString: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isStreaming: true,
      isError: false
    };
    setMessages(prev => [...prev, botMsgPlaceholder]);

    const startTime = Date.now();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const recentHistory = messages.slice(-6).map((m) => ({
        sender: m.sender,
        text: m.text
      }));

      const res = await querySyllabus({
        query: text,
        provider: provider,
        model: selectedModel,
        api_key: apiKey,
        base_url: baseUrl || null,
        target_document: targetDocument || null,
        chat_history: recentHistory,
        k: docsToRetrieve,
        temperature: temperature
      }, controller.signal);

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.detail || "Query failed");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let activeSources = [];
      let activeText = "";
      let currentEvent = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (let line of lines) {
          if (line.endsWith("\r")) {
            line = line.slice(0, -1);
          }
          if (!line) {
            currentEvent = null;
            continue;
          }

          if (line.startsWith("event:")) {
            currentEvent = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            let data = line.slice(5);
            if (data.startsWith(" ")) {
              data = data.slice(1);
            }
            
            if (currentEvent === "sources") {
              activeSources = JSON.parse(data.trim());
              setMessages(prev => {
                const updated = [...prev];
                const last = updated[updated.length - 1];
                if (last && last.sender === "bot") {
                  updated[updated.length - 1] = { ...last, sources: activeSources };
                }
                return updated;
              });
            } else if (currentEvent === "token" || currentEvent === null) {
              let tokenText = data;
              try {
                const parsedToken = JSON.parse(data);
                if (parsedToken && typeof parsedToken.token === "string") {
                  tokenText = parsedToken.token;
                }
              } catch (_) {}
              activeText += tokenText;
              setMessages(prev => {
                const updated = [...prev];
                const last = updated[updated.length - 1];
                if (last && last.sender === "bot") {
                  updated[updated.length - 1] = { ...last, text: activeText };
                }
                return updated;
              });
            } else if (currentEvent === "suggestions") {
              try {
                const parsedSuggestions = JSON.parse(data.trim());
                if (Array.isArray(parsedSuggestions)) {
                  setFollowupSuggestions(parsedSuggestions.slice(0, 3));
                }
              } catch (_) {}
            } else if (currentEvent === "error") {
              const err = JSON.parse(data.trim());
              activeText = `Error: ${err.detail}`;
              setMessages(prev => {
                const updated = [...prev];
                const last = updated[updated.length - 1];
                if (last && last.sender === "bot") {
                  updated[updated.length - 1] = {
                    ...last,
                    text: activeText,
                    isError: true,
                    isStreaming: false
                  };
                }
                return updated;
              });
            }
          }
        }
      }

      const responseTime = ((Date.now() - startTime) / 1000).toFixed(1) + "s";
      setMessages(prev => {
        const updated = [...prev];
        const last = updated[updated.length - 1];
        if (last && last.sender === "bot") {
          updated[updated.length - 1] = {
            ...last,
            text: activeText || last.text || "The model returned an empty response. Try another model or check your API key/quota.",
            responseTime,
            isStreaming: false,
            model: selectedModel
          };
        }
        const firstUser = updated.find((m) => m.sender === "user");
        const title = firstUser ? firstUser.text.slice(0, 60) : "New Chat";
        saveChatSession({
          session_id: activeSessionId,
          title,
          messages: updated
        }).then(() => loadChatSessions()).catch(() => {});
        return updated;
      });

    } catch (err) {
      if (err.name === "AbortError") {
        const responseTime = ((Date.now() - startTime) / 1000).toFixed(1) + "s";
        setMessages(prev => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last && last.sender === "bot") {
            updated[updated.length - 1] = {
              ...last,
              text: last.text || "*Generation stopped.*",
              responseTime,
              isStreaming: false
            };
          }
          return updated;
        });
      } else {
        setMessages(prev => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last && last.sender === "bot") {
            updated[updated.length - 1] = {
              ...last,
              text: `Could not get response. ${err.message}`,
              isError: true,
              isStreaming: false
            };
          }
          return updated;
        });
      }
    } finally {
      abortControllerRef.current = null;
      setStreaming(false);
    }
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const clickSuggestedPrompt = (promptText) => {
    if (!streaming) {
      handleSendMessage(promptText);
    }
  };

  return (
    <div className="flex h-screen w-full text-on-surface bg-background overflow-hidden relative font-sans">
      <Sidebar 
        fileInputRef={fileInputRef}
        handleFileUpload={handleFileUpload}
        onNewChat={handleNewChat}
        chatSessions={chatSessions}
        activeSessionId={activeSessionId}
        onSelectSession={handleSelectSession}
        onDeleteSession={handleDeleteSession}
        dbActive={dbActive}
        dbSize={dbSize}
        handleResetDatabase={handleResetDatabase}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        openEvaluation={() => setShowEvaluation(true)}
      />
      
      <main className="ml-[280px] w-[calc(100%-280px)] h-screen flex overflow-hidden">
        <ChatSection 
          messages={messages}
          selectedModel={selectedModel}
          setSelectedModel={setSelectedModel}
          localModels={localModels}
          ollamaOnline={ollamaOnline}
          provider={provider}
          setProvider={handleProviderChange}
          apiKey={apiKey}
          setApiKey={setApiKey}
          baseUrl={baseUrl}
          setBaseUrl={setBaseUrl}
          onFetchModels={handleFetchProviderModels}
          fetchingModels={fetchingModels}
          fetchError={fetchError}
          openSettings={() => setIsSettingsOpen(true)}
          streaming={streaming}
          inputText={inputText}
          setInputText={handleInputChange}
          handleSendMessage={handleSendMessage}
          onStopGeneration={handleStopGeneration}
          handleKeyPress={handleKeyPress}
          clickSuggestedPrompt={clickSuggestedPrompt}
          followupSuggestions={followupSuggestions}
          chatEndRef={chatEndRef}
          indexedDocsCount={indexedDocs.length}
          indexedDocs={indexedDocs}
          targetDocument={targetDocument}
          setTargetDocument={setTargetDocument}
          onFeedback={handleFeedback}
          openKnowledgeBase={() => setShowKnowledgeBase(true)}
        />
      </main>

      {showKnowledgeBase && (
        <KnowledgeBase 
          onClose={() => setShowKnowledgeBase(false)}
          fileInputRef={fileInputRef}
          uploading={uploading}
          uploadStatus={uploadStatus}
          uploadProgress={uploadProgress}
          indexedDocs={indexedDocs}
          handleDeleteDocument={handleDeleteDocument}
        />
      )}

      {showEvaluation && (
        <EvaluationModal
          onClose={() => setShowEvaluation(false)}
        />
      )}

      <SettingsPanel
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        chunkSize={chunkSize}
        setChunkSize={setChunkSize}
        chunkOverlap={chunkOverlap}
        setChunkOverlap={setChunkOverlap}
        docsToRetrieve={docsToRetrieve}
        setDocsToRetrieve={setDocsToRetrieve}
        temperature={temperature}
        setTemperature={setTemperature}
      />
    </div>
  );
}
