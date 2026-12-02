import React, { useState } from 'react';
import { ChevronDown, Check, Cpu, KeyRound, RefreshCw, Eye, EyeOff, Globe } from 'lucide-react';

const PROVIDERS = [
  { id: 'ollama', label: 'Ollama (Local / Cloud)' },
  { id: 'openrouter', label: 'OpenRouter API' },
  { id: 'huggingface', label: 'Hugging Face API' },
  { id: 'openai_compatible', label: 'OpenAI-Compatible' },
];

export default function ModelSelector({
  models,
  selectedModel,
  setSelectedModel,
  online,
  provider,
  setProvider,
  apiKey,
  setApiKey,
  baseUrl,
  setBaseUrl,
  onFetchModels,
  fetchingModels,
  fetchError,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [search, setSearch] = useState('');

  const filteredModels = search.trim()
    ? models.filter((m) => m.toLowerCase().includes(search.toLowerCase()))
    : models;

  const needsApiKey = provider !== 'ollama';
  const showBaseUrl = provider === 'ollama' || provider === 'openai_compatible';

  return (
    <div className="w-full flex flex-col gap-2.5">
      {/* Provider Selector */}
      <select
        value={provider}
        onChange={(e) => setProvider(e.target.value)}
        className="w-full bg-surface-variant px-2.5 py-2 rounded-lg border border-border text-xs font-medium text-on-surface focus:outline-none focus:border-primary"
      >
        {PROVIDERS.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>

      {/* Optional / Required Base URL */}
      {showBaseUrl && (
        <div className="relative flex items-center">
          <Globe size={13} className="absolute left-2.5 text-on-surface-variant" />
          <input
            type="text"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder={provider === 'ollama' ? 'http://127.0.0.1:11434 (optional)' : 'https://api.example.com/v1'}
            className="w-full bg-surface-variant pl-7 pr-2.5 py-1.5 rounded-lg border border-border text-xs text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary"
          />
        </div>
      )}

      {/* API Key Input + Fetch Button */}
      <div className="flex flex-col gap-1.5">
        <div className="relative flex items-center">
          <KeyRound size={13} className="absolute left-2.5 text-on-surface-variant" />
          <input
            type={showKey ? 'text' : 'password'}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder={needsApiKey ? 'Paste API Key...' : 'API Key (if cloud Ollama)'}
            className="w-full bg-surface-variant pl-7 pr-7 py-1.5 rounded-lg border border-border text-xs text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary"
          />
          <button
            type="button"
            onClick={() => setShowKey(!showKey)}
            className="absolute right-2 text-on-surface-variant hover:text-primary"
            title={showKey ? 'Hide key' : 'Show key'}
          >
            {showKey ? <EyeOff size={13} /> : <Eye size={13} />}
          </button>
        </div>

        <button
          type="button"
          onClick={onFetchModels}
          disabled={fetchingModels}
          className="w-full py-1.5 px-2.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
        >
          <RefreshCw size={12} className={fetchingModels ? 'animate-spin' : ''} />
          <span>{fetchingModels ? 'Fetching Models...' : 'Fetch Models'}</span>
        </button>

        {fetchError && (
          <div className="text-[11px] text-red-500 leading-tight px-1">
            {fetchError}
          </div>
        )}
      </div>

      {/* Model Dropdown */}
      <div className="relative w-full">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="w-full flex items-center justify-between bg-surface-variant px-3 py-2 rounded-lg border border-border hover:border-primary transition-colors text-sm"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Cpu size={15} className={online ? 'text-primary shrink-0' : 'text-gray-400 shrink-0'} />
            <span className="font-medium truncate text-xs">
              {selectedModel || 'Select Model'}
            </span>
          </div>
          <ChevronDown size={15} className={`text-on-surface-variant shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {isOpen && (
          <div className="absolute top-full left-0 mt-1 w-full bg-card border border-border rounded-lg shadow-lg z-50 overflow-hidden">
            {models.length > 6 && (
              <div className="p-1.5 border-b border-border">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter models..."
                  className="w-full bg-surface-variant px-2 py-1 rounded text-xs text-on-surface focus:outline-none"
                />
              </div>
            )}
            <div className="max-h-56 overflow-y-auto py-1">
              {filteredModels.length === 0 ? (
                <div className="px-3 py-2 text-xs text-on-surface-variant">
                  {models.length === 0 ? 'No models loaded. Click Fetch Models.' : 'No matching models.'}
                </div>
              ) : (
                filteredModels.map((model) => (
                  <button
                    key={model}
                    type="button"
                    onClick={() => {
                      setSelectedModel(model);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 flex items-center justify-between text-xs hover:bg-surface-variant transition-colors ${selectedModel === model ? 'bg-surface-container font-semibold text-primary' : ''}`}
                  >
                    <span className="truncate pr-2">{model}</span>
                    {selectedModel === model && <Check size={13} className="text-primary shrink-0" />}
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
