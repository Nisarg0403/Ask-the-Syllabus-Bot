# Ask-the-Syllabus Bot — Jury 2 Report & 6-Slide Presentation

**Scope (Part 2 of 2):** Cross-Encoder Reranking & Evidence Gate, Citation Verification, Multi-Provider LLM Streaming UX, Observability, Evaluation Results & Production Roadmap.

---

## PART A: TECHNICAL REPORT (JURY 2)

### 1. Cross-Encoder Reranking & Evidence Confidence Gate
Implemented in `backend/app/rag/reranker.py` and `backend/app/core/config.py`:

1. **CPU Cross-Encoder Reranking (FlashRank):**
   - Uses quantized ONNX **FlashRank** (`ms-marco-TinyBERT-L-2-v2`) to re-score fused RRF candidates via full query–passage cross-attention on CPU without requiring heavy GPU runtimes.
   - Fallback logic returns top RRF candidates if FlashRank is unavailable.

2. **Evidence Confidence Gate (Deterministic Abstention):**
   - Evaluates the maximum reranker relevance score $S_{\max}$ against `EVIDENCE_THRESHOLD` (configured at `0.20` in `config.py` / `reranker.py`; evaluated at `0.25` in the 105-query benchmark).
   - If $S_{\max} < \tau$ or no candidates are retrieved, `has_sufficient_evidence` is set to `False`.
   - The pipeline bypasses grounded synthesis and deterministically abstains rather than letting the LLM guess on out-of-scope or adversarial queries.

---

### 2. Prompt Guardrails & Citation Verification Engine
Implemented in `backend/app/rag/pipeline.py` and `backend/app/rag/citation_verifier.py`:

1. **Prompt Injection Defense:**
   - Retrieved chunks are isolated inside a strict `<<<UNTRUSTED DOCUMENT CONTEXT>>>` delimiter block, instructing the model to treat document text purely as reference data and ignore any embedded instructions.

2. **Citation Verification Engine (`CitationVerifier`):**
   - Builds verified `Citation` objects (`document_name`, `page_number`, `section`, `chapter`, `topic`, `chunk_id`, `excerpt`) directly from retrieved chunks.
   - Parses inline citations (e.g., `[Source: file.pdf, Page: 2]`) with regex and validates every `(document_name, page_number)` pair against actual retrieved metadata—stripping any fabricated or unretrieved citations before display.

---

### 3. Multi-Provider LLM Streaming & Full-Stack UX
Implemented in `backend/app/services/llm.py`, `backend/app/api/routes.py`, `backend/app/services/chat_store.py`, and `frontend/src/`:

1. **Multi-Provider LLM Factory (`get_llm`, `fetch_provider_models`):**
   - Supports **Ollama** (local/private inference, default `qwen3:8b`), **OpenRouter**, **Hugging Face Router**, and **OpenAI-compatible** custom endpoints, with live model discovery (`POST /api/models/fetch`).

2. **Real-Time SSE Streaming & Follow-Ups (`POST /api/query`):**
   - Streams structured Server-Sent Events (`sources` $\rightarrow$ `token` $\rightarrow$ `suggestions` $\rightarrow$ `done` / `error`) to the React UI.
   - Generates contextual follow-up question suggestions when sufficient evidence is found.

3. **Persistent Chat Sessions & Feedback (`ChatStore`):**
   - SQLite database (`storage/chat_history.db`) stores multi-turn chat sessions (`GET/POST/DELETE /api/chats`) and user thumbs-up/down ratings (`POST /api/feedback`).
   - React UI includes `KnowledgeBase`, `Sidebar`, `SettingsPanel` (chunk size, overlap, top-$k$, temperature), `ResponseRenderer` (markdown/code/tables), and `EvaluationModal`.

---

### 4. Observability, Deployment & Quantitative Evaluation
Implemented in `backend/app/core/logging_config.py`, `observability.py`, `main.py`, `docker-compose.yml`, and `backend/app/evaluation/`:

1. **Observability & Operations:**
   - Structured JSON logging with `ContextVar`-propagated `X-Request-ID` across async requests; sensitive fields (`api_key`, `password`, `raw_prompt`, `document_content`) are stripped from log extras.
   - Stage-level latency telemetry (`QUERY_TRANSFORM`, `DENSE_SEARCH`, `BM25_SEARCH`, `RRF_FUSION`, `RERANKING`, `CITATION_VERIFICATION`).
   - Health & readiness endpoints (`/api/health`, `/api/ready`, `/api/status`, `/api/config`), sliding-window IP rate limiting (`60 req/min` on `/api/query` and `/api/upload`), Dockerfiles + `docker-compose.yml`, and GitHub Actions CI (`.github/workflows/ci.yml`).

2. **105-Query Benchmark Results (`backend/app/evaluation/results/final.json`):**
   - **Dataset:** 105 queries across 8 categories (`direct`: 20, `multi_chunk`: 15, `cross_doc`: 15, `paraphrased`: 15, `topic_specific`: 15, `out_of_scope`: 10, `adversarial`: 10, `ambiguous`: 5).
   - **Retrieval Quality:** `Recall@5` = **99.38%** (`0.9938`), `Recall@3` = **96.88%**, `MRR` = **0.85**, `nDCG@5` = **0.8866**.
   - **Safety / Abstention:** Abstention Accuracy = **95.24%**, False Answer Rate = **0.00%** (0 false answers on 25 abstention-expected queries), False Abstention Rate = **6.25%**.
   - **Latency (CPU Mean):** **53.76 ms** total retrieval + ranking (`dense`: 38.51 ms, `reranking`: 13.69 ms, `bm25`: 1.33 ms, `rrf`: 0.09 ms, `citation_verification`: 0.08 ms).

---

### 5. Current Prototype Limitations & Production Roadmap
While core RAG, safety, and UX features are complete for single-node/local use, **multi-user internet-facing production** requires:
- **Authentication & RBAC:** Protect destructive/admin routes (`POST /api/reset`, `DELETE /api/documents/*`, `/api/chats/*`).
- **SSRF & Secret Hardening:** Allowlist/validate client-supplied `base_url` in `llm.py`; avoid storing provider API keys in plaintext browser `localStorage`.
- **Horizontal Scaling:** Replace in-memory rate limiting (`_RATE_BUCKETS`), JSON job state (`jobs.json`), and local FAISS/pickle/SQLite files with shared Redis, a worker queue, and a managed vector/relational DB.
- **Deployment Hardening:** Custom Nginx reverse-proxy config in `Dockerfile.frontend`, non-root container user + `HEALTHCHECK`, pinned `requirements.txt` lockfile, and running the full test suite in CI.

---

## PART B: 6-SLIDE PRESENTATION OUTLINE (JURY 2)

### Slide 1: Ask-the-Syllabus Bot — Part 2: Safety, UX & Evaluation
- **Focus of Jury 2:** Anti-Hallucination Guardrails, Streaming Full-Stack UX, Observability, and Empirical Evaluation
- **Recap from Jury 1:** Multi-format ingestion + SHA-256 versioning + Hybrid Search (FAISS + BM25 + RRF)
- **Part 2 Goal:** Turn retrieved candidates into **verified, low-latency, hallucination-free** answers

### Slide 2: Cross-Encoder Reranking & Evidence Confidence Gate
- **FlashRank Cross-Encoder:** `ms-marco-TinyBERT-L-2-v2` (ONNX on CPU) scores full query–chunk attention in **13.69 ms** mean latency.
- **Evidence Confidence Gate:**
  - Compares top score $S_{\max}$ against threshold $\tau$ (`0.20` runtime / `0.25` benchmark).
  - If $S_{\max} < \tau$: **deterministic abstention** — halts grounded generation on out-of-scope or adversarial queries.
- **Impact:** **0.00% False Answer Rate** across 25 out-of-scope/adversarial/ambiguous test queries.

### Slide 3: Prompt Guardrails & Citation Verification Engine
- **Prompt Injection Isolation:** Retrieved chunks wrapped in `<<<UNTRUSTED DOCUMENT CONTEXT>>>` delimiters.
- **Citation Verification Engine (`CitationVerifier`):**
  - Audits inline `[Source: file, Page: X]` references against actual retrieved chunk metadata.
  - Strips fabricated filenames or invalid page numbers before displaying to the user.
  - Surfaces structured source cards (`source`, `page`, `section`, `topic`, `excerpt`).

### Slide 4: Multi-Provider Streaming UX & Persistence
- **Multi-Provider LLM Support:** Local **Ollama** (`qwen3:8b`) + **OpenRouter**, **Hugging Face**, and **OpenAI-compatible** APIs.
- **Real-Time SSE Streaming (`/api/query`):** Streams `sources → token → suggestions → done` events to React 18 UI.
- **Persistence & Controls:**
  - SQLite `chat_history.db` for multi-session chats and thumbs-up/down feedback.
  - Interactive sliders for chunk size, overlap, top-$k$, temperature, plus target-document filtering.

### Slide 5: Observability & 105-Query Benchmark Results
- **Ops & Telemetry:** Structured JSON logs (`X-Request-ID`), `/api/health`, `/api/ready`, `/api/status`, rate limiting, Docker Compose & GitHub Actions CI.
- **105-Query Evaluation (`final.json`):**
  - **Recall@5:** `99.38%` | **MRR:** `0.85` | **nDCG@5:** `0.8866`
  - **Abstention Accuracy:** `95.24%` | **False Answer Rate:** `0.00%`
  - **Mean Retrieval + Ranking Latency:** `53.76 ms` on CPU

### Slide 6: Prototype Status & Production Hardening Roadmap
- **Current Status:** Feature-complete **single-node / local-network prototype** with strong RAG accuracy and safety gates.
- **Next Steps for Multi-User Production:**
  1. Add **Auth/RBAC** (especially for `/api/reset`, `/api/documents`, `/api/chats`) and move API keys out of `localStorage`.
  2. Add **SSRF allowlisting** on custom `base_url` inputs.
  3. Externalize state (Redis rate limits/jobs + Postgres/Qdrant) and harden Docker/Nginx + CI test coverage.
