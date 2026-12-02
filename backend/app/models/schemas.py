from pydantic import BaseModel, Field
from typing import List, Optional

class QueryRequest(BaseModel):
    query: str = Field(..., description="User question to answer against syllabi")
    provider: str = Field(default="Ollama", description="LLM Provider: ollama, openrouter, huggingface, or openai_compatible")
    model: str = Field(..., description="Target model name")
    api_key: Optional[str] = Field(default=None, description="Provider API key if applicable")
    base_url: Optional[str] = Field(default=None, description="Optional custom provider base URL")
    target_document: Optional[str] = Field(default=None, description="Optional specific PDF filename to scope retrieval")
    k: int = Field(default=4, ge=1, le=10, description="Top-k chunks to retrieve")
    temperature: float = Field(default=0.2, ge=0.0, le=1.0, description="LLM sampling temperature")
    chat_history: Optional[List[dict]] = Field(default=None, description="Optional previous chat turn history for context rewriting")

class FetchModelsRequest(BaseModel):
    provider: str = Field(..., description="LLM Provider: ollama, openrouter, huggingface, or openai_compatible")
    api_key: Optional[str] = Field(default=None, description="Provider API key")
    base_url: Optional[str] = Field(default=None, description="Optional custom base URL")

class DocumentInfo(BaseModel):
    filename: str
    size: str
    indexed_at: str

class DocumentsResponse(BaseModel):
    documents: List[DocumentInfo]

class StatusResponse(BaseModel):
    active: bool
    size: str
    raw_size_bytes: int

class ModelsResponse(BaseModel):
    online: bool
    models: List[str]

class SaveChatRequest(BaseModel):
    session_id: str
    title: str = "New Chat"
    messages: List[dict] = Field(default_factory=list)

class FeedbackRequest(BaseModel):
    rating: str = Field(..., pattern="^(up|down)$")
    session_id: Optional[str] = None
    message_index: Optional[int] = None
    query: str = ""
    model: str = ""
