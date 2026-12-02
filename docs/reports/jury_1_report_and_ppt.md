# Ask-the-Syllabus Bot — Jury 1 Report & 6-Slide Presentation

**Scope (Part 1 of 2):** Problem Statement, System Architecture, Multi-Format Ingestion & Versioning, and Hybrid Retrieval Core.

---

## PART A: TECHNICAL REPORT (JURY 1)

### 1. Executive Summary & Problem Statement
Academic institutions distribute critical policies—grading rubrics, exam schedules, late-submission penalties, attendance rules, and project specifications—across lengthy, multi-format documents (course syllabi, implementation guides, spreadsheets, and slide decks). Students and faculty face three recurring problems:
1. **Information Friction:** Details are buried inside 15–45+ page documents, causing repetitive manual searching and faculty inquiries.
2. **Policy Drift:** Syllabi and guidelines are revised mid-term, leaving stale local copies conflicting with updated versions.
3. **Failure of Existing Tools:**
   - **Keyword Search (`Ctrl+F`):** Fails on natural-language phrasing and synonyms (e.g., searching *"late submission"* vs. *"delay penalty"*).
   - **Generic LLMs (e.g., ChatGPT):** Have no access to private institutional documents and confidently hallucinate dates or grading weights.
   - **Naive Single-Vector RAG:** Misses exact alphanumeric identifiers (such as `PS 157`, `Topic 162`, or course codes like `CS200PS`) and lacks abstention or citation verification.

**Ask-the-Syllabus Bot** addresses these gaps with a full-stack Hybrid RAG assistant built on **FastAPI** and **React 18 + Vite**, combining dense semantic search (**FAISS**), sparse lexical search (**Okapi BM25**), **Reciprocal Rank Fusion (RRF)**, cross-encoder reranking, and deterministic citation verification.

---

### 2. System Architecture & Technology Stack
The current prototype is structured as a decoupled client-server application (`backend/` and `frontend/`):

| Layer | Technology | Role in Current Prototype |
| :--- | :--- | :--- |
| **Frontend UI** | React 18 + Vite + Tailwind | Single-page chat, knowledge base, settings, and evaluation UI (`frontend/src/App.jsx`) |
| **Backend API** | FastAPI + Uvicorn | Async REST endpoints and Server-Sent Events (SSE) streaming (`backend/app/main.py`, `routes.py`) |
| **Dense Embeddings** | `sentence-transformers/all-MiniLM-L6-v2` | 384-dimensional normalized semantic embeddings (`backend/app/rag/embeddings.py`) |
| **Vector Store** | FAISS (`faiss-cpu`) | Local persistent vector similarity search (`storage/faiss/`) |
| **Sparse Index** | `rank-bm25` (`BM25Okapi`) | Exact keyword, acronym, and alphanumeric identifier matching (`backend/app/rag/bm25.py`) |
| **Rank Fusion** | Reciprocal Rank Fusion (RRF, $k=60$) | Merges dense and sparse rankings without score-scale mismatch (`backend/app/rag/rrf.py`) |
| **Reranker & Gate** | FlashRank (`ms-marco-TinyBERT-L-2-v2`) | CPU cross-encoder reranking + evidence threshold gate *(covered in detail in Jury 2)* |
| **Metadata & State** | SQLite + JSON Manifest | Document registry (`registry.db`), chat history (`chat_history.db`), `index_manifest.json`, `jobs.json` |

---

### 3. Multi-Format Ingestion, Structure-Aware Chunking & Versioning
Implemented in `backend/app/rag/ingestion.py`, `backend/app/services/registry.py`, `backend/app/services/manifest.py`, and `backend/app/services/jobs.py`:

1. **Multi-Format Document Support (7 Formats):**
   - Supported extensions (`SUPPORTED_EXTENSIONS` in `config.py`): `.pdf` (`pypdf`), `.docx` (`python-docx`), `.xlsx` / `.xls` (`openpyxl`), `.pptx` (`python-pptx`), `.md`, and `.txt`.
   - Upload validation enforces extension checks, non-empty payloads, filename sanitization (`os.path.basename`), and `MAX_UPLOAD_SIZE_MB = 25` (HTTP `413` on overflow).

2. **Structure-Aware Chunking (`structure_aware_split`):**
   - Uses `RecursiveCharacterTextSplitter` with default `chunk_size = 1000` and `chunk_overlap = 200` (configurable via UI sliders).
   - Extracts and carries forward **Section**, **Chapter/Module/Unit**, and **Topic/Project/PS** headers across chunk boundaries.
   - Automatically prepends `[Section: ...]` and numeric identifier aliases (e.g., `[Topic 157 / Project 157 / Problem Statement 157 / PS 157]`) to improve both dense and BM25 recall.
   - Assigns deterministic chunk IDs (`<checksum[:8]>_p<page>_c<idx>`).

3. **SHA-256 Deduplication, Versioning & Async Jobs:**
   - Computes a **SHA-256 checksum** for every uploaded file to prevent duplicate indexing.
   - Tracks document versions in SQLite (`registry.db`, exposed via `GET /api/documents/{doc_name}/versions`) and records index schema/vector counts in `index_manifest.json`.
   - When `BACKGROUND_INGESTION_ENABLED=true`, `POST /api/upload` queues a background task via `IngestionJobManager` (`QUEUED -> PROCESSING -> COMPLETED / FAILED`), polled by the UI at `GET /api/jobs/{job_id}`, with automatic stale-job recovery on server restart.

---

### 4. Query Transformation & Hybrid Retrieval Core
Implemented in `backend/app/rag/pipeline.py` and `backend/app/rag/query_transform.py`:

1. **Single-Document Scoping (`resolve_target_document`):**
   - Automatically detects when a user query names a specific uploaded file or distinctive filename token (or honors an explicit `target_document` dropdown selection) and filters both dense and sparse candidates to that document.

2. **Query Normalization, Multi-Turn Rewriting & Synonym Expansion:**
   - Resolves follow-up pronouns (e.g., *"it"*, *"this topic"*, *"that section"*) using the last 4 turns of `chat_history` (`rewrite_query`).
   - Expands numeric identifiers (e.g., `project 157` $\rightarrow$ `Topic 157 Project 157 Problem Statement 157 PS 157`).
   - Generates domain synonym branches (`expand_query_intent_branches`) for academic terms like *late/delay*, *grading/marks/weightage*, *jury/ESE*, and *policy/guidelines*.

3. **Parallel Hybrid Search & RRF Fusion:**
   - Queries **FAISS** (converting L2 distance to similarity via $1 / (1 + d)$) and **BM25Okapi** across the expanded query branches.
   - Combines the dense and sparse ranked lists using **Reciprocal Rank Fusion**:
     $$\text{RRF}(d) = \sum_{i} \frac{1}{60 + \text{rank}_i(d)}$$
   - Passes the fused top candidates forward to Stage 2 (Cross-Encoder Reranking, Evidence Gate, Citation Verification, and Streaming Generation — covered in **Jury 2**).

---

## PART B: 6-SLIDE PRESENTATION OUTLINE (JURY 1)

### Slide 1: Ask-the-Syllabus Bot — Part 1: Foundation & Hybrid Retrieval
- **Subtitle:** Mitigating Academic Information Friction with Hybrid RAG
- **Focus of Jury 1:** Problem Motivation, System Architecture, Multi-Format Ingestion & Versioning, and Hybrid Search Core
- **Key Highlights:**
  - Full-stack architecture: **FastAPI** backend + **React 18 / Vite** frontend
  - **7 supported formats:** PDF, DOCX, XLSX, XLS, PPTX, MD, TXT
  - **Hybrid Retrieval:** FAISS (`all-MiniLM-L6-v2`) + Okapi BM25 + RRF ($k=60$)

### Slide 2: Problem Statement & Why Existing Approaches Fail
- **Academic Information Friction:** Critical rules (exam dates, grading weights, late penalties, project topics) are buried in 15–45+ page syllabi and revised mid-term.
- **Why Existing Solutions Fall Short:**
  - **Keyword Search (`Ctrl+F`):** Fails on synonyms and natural language.
  - **Generic LLMs (ChatGPT):** No private institutional context; hallucinate policies.
  - **Naive Single-Vector RAG:** Misses exact codes (`PS 157`, `CS200PS`) and lacks confidence gating.
- **Our Goal:** Accurate, grounded, page-cited answers over private academic documents.

### Slide 3: System Architecture & Technology Stack
- **Client Layer:** React 18 + Vite SPA (`App.jsx`, Knowledge Base, Chat, Settings, Evaluation Modal)
- **API Gateway:** FastAPI + Uvicorn (REST + SSE streaming)
- **Retrieval & Indexing:**
  - Dense: `all-MiniLM-L6-v2` (384-dim) in **FAISS CPU**
  - Sparse: **Rank-BM25** (`BM25Okapi`)
  - Fusion: **Reciprocal Rank Fusion** ($k=60$)
- **Persistence:** SQLite (`registry.db`, `chat_history.db`) + `index_manifest.json` + `jobs.json`

### Slide 4: Multi-Format Ingestion, Chunking & Versioning
- **Upload Guardrails:** Extension whitelist (7 formats), filename sanitization, 25 MB size limit.
- **Structure-Aware Chunking (`1000 / 200` default):**
  - Carries forward **Section / Chapter / Topic** metadata across chunk boundaries.
  - Injects `[Topic X / Project X / Problem Statement X / PS X]` aliases for exact lookup.
- **Deduplication & Async Jobs:**
  - **SHA-256** checksums prevent duplicate indexing and track versions in SQLite.
  - Background job queue (`QUEUED → PROCESSING → COMPLETED/FAILED`) with startup crash recovery.

### Slide 5: Query Transformation & Hybrid Retrieval Core
- **Single-Document Scoping:** Auto-detects target document from query or UI dropdown (`resolve_target_document`).
- **Query Transformation (`query_transform.py`):**
  - Multi-turn pronoun resolution from recent chat history.
  - Numeric alias expansion & academic synonym branching (*late/penalty*, *grading/marks*, *ESE/jury*).
- **Hybrid Search + RRF:**
  - Dense semantic recall (FAISS) + exact lexical precision (BM25) fused via $\text{RRF}(d) = \sum \frac{1}{60 + \text{rank}_i(d)}$.

### Slide 6: Jury 1 Summary & Handoff to Jury 2
- **Completed in Part 1:**
  - End-to-end multi-format ingestion with SHA-256 versioning and async job tracking.
  - Structure-aware chunking + query rewriting + FAISS/BM25/RRF hybrid retrieval.
- **Next in Part 2 (Jury 2):**
  - FlashRank Cross-Encoder Reranking & Evidence Confidence Gate (abstention).
  - Prompt Guardrails, Citation Verification, Multi-Provider LLM Streaming, Observability & 105-Query Benchmark Results.
