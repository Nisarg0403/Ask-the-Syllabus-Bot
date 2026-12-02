# Project Implementation Proposal: Ask-the-Syllabus Bot ⚡
## Production-Grade Academic Retrieval-Augmented Generation (RAG) System

> **Project Lead / Proposer:** Nisarg Patel  
> **Topic / Domain:** Topic 162 — Retrieval-Augmented Generation (GenAI & Information Retrieval)  
> **Document Format:** 6-Slide Master Project Defense & Implementation Plan (`project_ppt.md`)  
> **Document Nature:** Prospective Engineering Plan ("How I Will Build It")  

---

## 📑 Slide Deck Structure (6 Slides)

- **[Slide 1: Introduction & Problem Statement](#slide-1-introduction--problem-statement)**
- **[Slide 2: Objectives, Aims & Proposed Success Metrics](#slide-2-objectives-aims--proposed-success-metrics)**
- **[Slide 3: Proposed Methodology & End-to-End Architecture](#slide-3-proposed-methodology--end-to-end-architecture)**
- **[Slide 4: Proposed Technology Stack & Architectural Justifications](#slide-4-proposed-technology-stack--architectural-justifications)**
- **[Slide 5: Phase-Wise Implementation Roadmap (Phases 1, 2, 3)](#slide-5-phase-wise-implementation-roadmap-phases-1-2-3)**
- **[Slide 6: Literature Review & Crawl4AI Web Intelligence](#slide-6-literature-review--crawl4ai-web-intelligence)**

---

### Slide 1: Introduction & Problem Statement

# 🎓 Slide 1: Introduction & Problem Statement

### 1. Project Background
In higher education institutions, course syllabi, curriculum guides, and academic policy manuals serve as the foundational contract between instructors and students. Across an academic semester, students and teaching staff routinely consult multiple extensive documents (15–45 pages each) containing grading policies, assignment deadlines, attendance rules, academic integrity clauses, and final evaluation schedules.

### 2. The Core Problem: Academic Information Friction
- **Information Fragmentation & High Search Cost:** Critical policy details (e.g., late submission penalty schedules, grade distributions, office hour locations) are scattered across voluminous text.
- **Mid-Semester Revisions:** Syllabi are frequently revised during the term (e.g., modified jury dates or revised project rubrics), causing inconsistencies between outdated local files and active university portals.
- **Zero Tolerance for Hallucinations:** In an academic context, an incorrect exam date or fabricated grading rubric carries direct academic and administrative penalties.

```mermaid
graph TD
    A["Course Syllabi & Guidelines (PDFs & Portals)"] --> B["Academic Information Bottlenecks"]
    B --> C["Cognitive Overload (100+ pages across semester)"]
    B --> D["Faculty Burnout (Repetitive policy emails)"]
    B --> E["Mid-Term Policy Drift (Stale local copies)"]
    
    F["Limitations of Existing Solutions"] --> G["Ctrl+F Search: Fails on semantic synonyms & natural queries"]
    F --> H["Generic LLMs (ChatGPT): Hallucinates grading rubrics without grounding"]
    F --> I["Naive Vector RAG: Lacks keyword precision & answers out-of-scope queries blindly"]
```

### 3. Limitations of Existing Solutions
1. **Traditional Keyword Search (Ctrl+F):** Purely syntactic. Fails completely when student queries use natural language or synonyms (e.g., asking *"When is the final viva?"* when the document labels it *"Capstone Jury Evaluation"*).
2. **Generic Commercial LLMs (ChatGPT / Claude):** Unaware of institutional documents. Under standard prompting, they invent convincing but false grading percentages based on generic internet training data.
3. **Naive Single-Vector RAG:** Suffers from semantic drift on alphanumeric course codes (`CS200PS`, `GENAI_JURY`), lacks confidence calibration, and forces an answer even when the requested information is absent from the syllabus.

> **Presenter Talking Point:**  
> *"Course syllabi are institutional contracts. In this project, I will build an academic assistant that solves information discovery while enforcing mathematical evidence thresholds so it never invents answers."*

---

### Slide 2: Objectives, Aims & Proposed Success Metrics

# 🎯 Slide 2: Objectives, Aims & Proposed Success Metrics

### 1. Primary Aim
To design, implement, and deploy **Ask-the-Syllabus Bot**—a production-grade, zero-hallucination academic assistant that ingests multi-format course syllabi and web portals, performs multi-stage hybrid retrieval (dense + sparse) with cross-encoder re-ranking, and delivers real-time streaming answers backed by verifiable page-level citations and deterministic abstention.

### 2. Specific Engineering Objectives
1. **Build a Page-Aware Ingestion Pipeline:** Implement robust PDF parsing with layout extraction, recursive character chunking, and SHA-256 cryptographic hashing to eliminate vector duplication and enable incremental document versioning (`v1` $\rightarrow$ `v2`) in an SQLite registry.
2. **Design a Hybrid Retrieval Core:** Couple dense vector search (`all-MiniLM-L6-v2` via FAISS) with sparse lexical search (Okapi BM25) and combine their rankings using Reciprocal Rank Fusion ($k=60$) to capture both semantic concepts and exact course codes.
3. **Implement Cross-Encoder Re-Ranking:** Integrate a lightweight cross-encoder (FlashRank with TinyBERT) to compute deep token-to-token cross-attention between queries and retrieved passages within a low latency budget on CPU.
4. **Develop an Evidence Confidence Gate:** Implement a calibrated confidence threshold ($\tau = 0.25$) that intercepts low-confidence queries and triggers deterministic abstention (*"I couldn't find sufficient evidence in the uploaded documents..."*) rather than guessing.
5. **Construct a Bidirectional Citation Verifier:** Audit generated citations (`[Source: filename, Page: X]`) against actual retrieved chunk content before displaying results to the user.
6. **Integrate Dynamic Web Crawling via Crawl4AI:** Build an automated web crawler to ingest dynamic university course portals, faculty websites, and schedule tables into clean, LLM-ready Markdown.

### 3. Proposed Evaluation Framework & Target Criteria
The implementation will be evaluated against a curated benchmark of supported, multi-document, and out-of-scope academic questions:

```text
+------------------------------------+---------------------------------------------------------------+
| EVALUATION DIMENSION               | PROPOSED TARGET CRITERIA & SUCCESS MEASURE                    |
+------------------------------------+---------------------------------------------------------------+
| Retrieval Recall (Recall@5)        | Target >= 95% of relevant syllabus passages in Top-5 candidates|
| Retrieval Ranking (MRR & nDCG@5)   | Target MRR >= 0.80 and nDCG@5 >= 0.85 for top-rank precision |
| Hallucination Control              | 0% false answers on out-of-scope / unsupported questions      |
| Abstention Accuracy                | Correctly identify and abstain on >= 95% of unsupported queries|
| Citation Precision                 | 100% of generated inline citations verified against raw text  |
| End-to-End Retrieval Latency       | P95 retrieval latency < 100 ms on commodity CPU hardware      |
| Code Quality & Test Coverage       | Comprehensive automated unit and integration test suite       |
+------------------------------------+---------------------------------------------------------------+
```

> **Presenter Talking Point:**  
> *"The goal of this implementation is not merely to build a chatbot, but to build a reliable academic system with explicit, testable criteria: high retrieval recall, sub-100ms latency, and zero tolerance for fabricated answers."*

---

### Slide 3: Proposed Methodology & End-to-End Architecture

# ⚙️ Slide 3: Proposed Methodology & End-to-End Architecture

### 1. Proposed End-to-End Execution Flow

```text
  React (Vite) Frontend UI ◄──── Server-Sent Events (SSE Stream) ◄──── Citation Verifier
             │                                                               ▲
             ▼ REST API                                                      │ Verified Tokens
   FastAPI Gateway (Request ID & CORS)                                 Qwen3 / Ollama (8B)
             │                                                               ▲
             ▼                                                               │
  Query Normalization & Expansion                                      Evidence Gate (Score >= 0.25)
             │                                                               ▲
    ┌────────┴──────────────────────────┐                                    │
    ▼                                   ▼                                    │
FAISS Dense Search (all-MiniLM-L6-v2)  BM25 Sparse Search (Rank-BM25)        │ Top 5 Chunks
    │                                   │                                    │
    └─────────────────┬─────────────────┘                                    │
                      ▼                                                      │
         Reciprocal Rank Fusion (k=60) ────────► FlashRank Reranker (TinyBERT)
```

### 2. Multi-Stage Pipeline Breakdown

```mermaid
sequenceDiagram
    autonumber
    actor User as Student / User
    participant UI as React Frontend
    participant API as FastAPI Gateway
    participant Ret as Hybrid Retriever (FAISS + BM25)
    participant Rerank as FlashRank Reranker
    participant Gate as Evidence Gate (tau = 0.25)
    participant LLM as Qwen3:8B (Ollama)
    participant Verifier as Citation Engine

    User->>UI: Enters query: "When is the Generative AI jury exam?"
    UI->>API: POST /api/chat/stream {query, history}
    API->>Ret: Parallel Search (FAISS Dense Top-20 + BM25 Sparse Top-20)
    Ret-->>API: Dense & Sparse Candidate Lists
    API->>Ret: Compute RRF Fusion Score: RRF(d) = Sum [1 / (60 + rank_i)]
    Ret-->>API: Top 10 Unified Candidates
    API->>Rerank: Cross-Attention Rescore (ms-marco-TinyBERT-L-2-v2)
    Rerank-->>API: Top 5 Reranked Chunks with Calibrated Probabilities
    API->>Gate: Evaluate Max Score against Threshold (tau = 0.25)
    alt Max Score < 0.25 (Out-of-Scope Query)
        Gate-->>API: Trigger Deterministic Abstention
        API-->>UI: "I couldn't find sufficient evidence in the uploaded documents."
    else Max Score >= 0.25 (Sufficient Evidence)
        Gate-->>API: Pass Context to LLM Prompt (UNTRUSTED CONTEXT Guardrails)
        API->>LLM: Stream Tokens via Ollama
        LLM-->>Verifier: Raw Output with [Source: file, Page: X]
        Verifier->>Verifier: Match Citation Substrings against Raw Chunks
        Verifier-->>UI: Verified SSE Token Stream
        UI-->>User: Render Formatted Answer + Clickable Citation Drawer
    end
```

### 3. Key Algorithmic Formulations
- **Reciprocal Rank Fusion (RRF):** Fuses dense and sparse rankings without score scale dependency:
  $$\text{RRF}(d) = \sum_{m \in \{\text{Dense}, \text{Sparse}\}} \frac{1}{60 + \text{rank}_m(d)}$$
- **Evidence Confidence Gate Rule:** Deterministic fallback when evidence is lacking:
  $$\text{Action} = \begin{cases} \text{LLM Synthesis with Context}, & \text{if } \max_i s(c_i) \ge 0.25 \\ \text{Deterministic Abstention (Zero Hallucination)}, & \text{if } \max_i s(c_i) < 0.25 \end{cases}$$

> **Presenter Talking Point:**  
> *"I have structured the pipeline with dual safety barriers: First, the Evidence Gate intercepts low-confidence retrievals before the LLM even runs. Second, the Citation Verifier audits every cited claim against the raw text before streaming it to the user."*

---

### Slide 4: Proposed Technology Stack & Architectural Justifications

# 💻 Slide 4: Proposed Technology Stack & Architectural Justifications

### 1. Proposed Technology Selection Matrix
```text
+-----------------------+--------------------------+-----------+----------------------------------------------+
| SYSTEM LAYER          | TECHNOLOGY SELECTED      | VERSION   | PROPOSED ARCHITECTURAL ROLE                  |
+-----------------------+--------------------------+-----------+----------------------------------------------+
| Frontend Client       | React.js + Vite          | 18.2.0    | Fast, modular Single Page Application        |
| UI / Styling          | Tailwind CSS + Lucide    | 3.4.0     | Responsive dark/light theme & drawer modals  |
| API Web Framework     | FastAPI + Uvicorn        | 0.111.0   | High-performance asynchronous REST gateway   |
| Streaming Protocol    | Server-Sent Events (SSE) | Starlette | Real-time token streaming with low TTFT      |
| Local LLM Engine      | Ollama / Qwen3:8B        | 0.1.32+   | Private on-premise inference (zero cloud cost)|
| Dense Embeddings      | all-MiniLM-L6-v2         | 3.0.0     | 384-dimensional normalized vector space      |
| Vector Store          | FAISS (CPU Optimized)    | 1.8.0     | Fast in-memory Approximate Nearest Neighbor  |
| Sparse Lexical Engine | Rank-BM25                | 0.2.2     | Exact keyword, acronym, and course code match|
| Cross-Encoder Rerank  | FlashRank (TinyBERT)     | 0.2.4     | ONNX CPU cross-attention (No CUDA required)  |
| Document Ingestion    | PyPDF                    | 4.2.0     | Page-level PDF text and metadata extraction  |
| Metadata Ledger       | SQLite 3                 | Built-in  | SHA-256 hash deduplication & version ledger  |
| Web Scraping Engine   | Crawl4AI                 | 0.4.0+    | Dynamic JS crawler for university portals    |
| Testing & Validation  | PyTest + PyTest-Asyncio  | 8.0.0+    | Automated unit, safety, and integration tests|
+-----------------------+--------------------------+-----------+----------------------------------------------+
```

### 2. Architectural Justifications: Why These Specific Choices?
1. **Why FAISS + BM25 instead of ChromaDB / Pinecone alone?**  
   Dense vector embeddings alone frequently miss exact alphanumeric course tokens (e.g., `CS200PS_GUIDE`, `W5D2`). Okapi BM25 guarantees $100\%$ keyword precision, while FAISS captures conceptual inquiries. Combining them via RRF eliminates both lexical and semantic blindspots without cloud API fees.
2. **Why FlashRank instead of standard PyTorch Cross-Encoders?**  
   Standard PyTorch cross-encoders require heavy multi-gigabyte runtimes and dedicated GPU memory. FlashRank uses a quantized TinyBERT model executed via ONNX Runtime on CPU, re-ranking candidate chunks in under $35\text{ms}$ with negligible memory footprint.
3. **Why Local Ollama with Qwen3:8B?**  
   Syllabi contain sensitive institutional policies, exam schedules, and faculty contact details. Local Ollama inference ensures zero cloud data egress, while Qwen3:8B demonstrates superior instruction following and strict context adherence.
4. **Why Crawl4AI for Web Crawling?**  
   Modern university course portals are built with React, Angular, or Canvas LMS. Standard scraping tools (`BeautifulSoup`, `requests`) fail on client-rendered DOMs. Crawl4AI runs an async headless browser, executes JavaScript, strips navigational noise, and generates clean Markdown.

> **Presenter Talking Point:**  
> *"Every choice in this stack is carefully selected for speed, privacy, and correctness. The entire architecture runs locally on commodity hardware without requiring cloud subscriptions or specialized GPUs."*

---

### Slide 5: Phase-Wise Implementation Roadmap (Phases 1, 2, 3)

# 🗓️ Slide 5: Phase-Wise Implementation Roadmap

```mermaid
gantt
    title Ask-the-Syllabus Bot Implementation Roadmap
    dateFormat  YYYY-MM-DD
    section Phase 1: Foundation (MVP)
    PDF Parsing & Character Chunking        :2026-08-01, 7d
    FAISS Dense Index & MiniLM Embeddings   :2026-08-08, 7d
    Ollama LLM Prompt Integration & Chat UI :2026-08-15, 7d
    section Phase 2: Hybrid & Grounding
    BM25 Sparse Index & RRF Fusion          :2026-08-22, 7d
    FlashRank Cross-Encoder & Evidence Gate :2026-08-29, 7d
    SHA-256 Versioning & SQLite Registry    :2026-09-05, 7d
    Comprehensive Testing & Benchmarking    :2026-09-12, 7d
    section Phase 3: Web & Scale
    Crawl4AI Live Portal Web Harvester      :2026-09-19, 10d
    Multi-Course Comparative Querying       :2026-09-29, 8d
    Multi-Modal Table & Calendar Extractor  :2026-10-07, 10d
    CI/CD Automated Regression Suite        :2026-10-17, 7d
```

### 1. Phase 1: Foundation & Baseline Pipeline (MVP)
- **Scope & Objectives:** Build an initial working proof-of-concept pipeline to validate basic RAG mechanics.
- **What I Will Do:**
  - Build PDF upload and text extraction using PyPDF with page-level metadata tracking.
  - Implement recursive character text chunking (chunk size: $500$, chunk overlap: $100$).
  - Generate dense embeddings with `sentence-transformers/all-MiniLM-L6-v2` and index into FAISS.
  - Connect a FastAPI endpoint to local Ollama (Qwen3:8B) and build a single-page React chat interface.

### 2. Phase 2: Production Hardening, Hybrid Search & Anti-Hallucination Core
- **Scope & Objectives:** Overcome single-vector limitations by adding lexical search, reranking, and confidence gating.
- **What I Will Do:**
  - Add an Okapi BM25 sparse index and implement Reciprocal Rank Fusion ($k=60$) to merge dense and sparse results.
  - Integrate FlashRank CPU cross-encoder reranking to re-score fused candidates.
  - Implement the Evidence Confidence Gate ($\tau = 0.25$) for deterministic abstention on out-of-scope questions.
  - Build the Citation Verification Engine to match generated source tags against raw chunk text.
  - Create the SHA-256 document registry in SQLite for duplicate prevention and version increments (`v1` $\rightarrow$ `v2`).
  - Implement an asynchronous background ingestion job manager with status tracking.
  - Build a comprehensive suite of automated unit, integration, and safety tests.

### 3. Phase 3: Autonomous Web Crawling, Multi-Modal & Scale
- **Scope & Objectives:** Expand the system from static PDF files into a dynamic institutional knowledge assistant.
- **What I Will Do:**
  - Integrate **Crawl4AI** to scrape dynamic university syllabus portals, faculty websites, and schedule tables into Markdown.
  - Implement table and calendar layout extraction (`pdfplumber` / vision models) to preserve complex grading matrices.
  - Enable multi-course comparative reasoning (e.g., *"Compare the grading weights between CS101 and CS202"*).
  - Configure CI/CD automated regression pipelines to ensure retrieval quality remains consistent during future updates.

> **Presenter Talking Point:**  
> *"The project follows an incremental engineering approach: Phase 1 establishes the baseline pipeline; Phase 2 introduces hybrid search, reranking, and strict anti-hallucination gating; Phase 3 extends the system to dynamic web portals using Crawl4AI and multi-modal schedules."*

---

### Slide 6: Literature Review & Crawl4AI Web Intelligence

# 📚 Slide 6: Literature Review & Crawl4AI Web Intelligence

### 1. Peer-Reviewed Academic Foundations

```text
+------------------------------------+--------------------------+-----------------------+-----------------------------------------------+
| RESEARCH FOCUS                     | AUTHORS / VENUE          | PAPER LINK / SOURCE   | CORE CONTRIBUTION TO OUR ARCHITECTURE         |
+------------------------------------+--------------------------+-----------------------+-----------------------------------------------+
| Foundational RAG Architecture      | Lewis et al.             | arXiv:2005.11401      | Non-parametric vector retrieval conditioning  |
|                                    | (NeurIPS 2020)           | https://arxiv.org/abs/2005.11401 | for factual grounding & hallucination drop.   |
+------------------------------------+--------------------------+-----------------------+-----------------------------------------------+
| Lexical Scoring & Probabilistic IR | Robertson & Zaragoza     | Cambridge Tech Report | Mathematical foundation for BM25 term         |
| (BM25 Algorithm)                   | (Foundations & Trends)   | https://www.cl.cam.ac.uk/techreports/UCAM-CL-TR-356.pdf | saturation & document length normalization.   |
+------------------------------------+--------------------------+-----------------------+-----------------------------------------------+
| Reciprocal Rank Fusion             | Cormack, Clarke, Buttcher| ACM SIGIR 2009        | Proved rank-based reciprocal fusion           |
| (Multi-Ranker Fusion)              | (SIGIR 2009)             | https://dl.acm.org/doi/10.1145/1571941.1572114 | outperforms score normalization without tuning.|
+------------------------------------+--------------------------+-----------------------+-----------------------------------------------+
| Sentence-BERT Dense Embeddings     | Reimers & Gurevych       | EMNLP 2019            | Siamese BERT networks for computationally     |
| (MiniLM Bi-Encoder)                | (ACL Anthology)          | https://arxiv.org/abs/1908.10084 | efficient, semantically meaningful embeddings.|
+------------------------------------+--------------------------+-----------------------+-----------------------------------------------+
| Passage Re-ranking with BERT       | Nogueira & Cho           | arXiv:1901.04085      | Cross-encoder query-passage cross-attention   |
| (Cross-Encoder Architecture)       | (arXiv 2019)             | https://arxiv.org/abs/1901.04085 | demonstrating massive top-1 precision boosts. |
+------------------------------------+--------------------------+-----------------------+-----------------------------------------------+
| Lightweight CPU Reranking          | Prithiviraj Damodaran    | GitHub Repository     | ONNX-quantized cross-encoder reranker         |
| (FlashRank Library)                | (Open Source 2024)       | https://github.com/PrithivirajDamodaran/FlashRank | achieving sub-35ms CPU inference without CUDA.|
+------------------------------------+--------------------------+-----------------------+-----------------------------------------------+
| Adaptive Retrieval & Self-Critique | Asai et al.              | ICLR 2024             | Model self-reflection tokens to evaluate      |
| (Self-RAG Framework)               | (arXiv:2310.11511)       | https://arxiv.org/abs/2310.11511 | retrieval relevance and trigger abstention.   |
+------------------------------------+--------------------------+-----------------------+-----------------------------------------------+
| Corrective RAG & Confidence Gates  | Yan et al.               | arXiv:2401.15884      | Calibrated confidence thresholds to evaluate  |
| (CRAG Framework)                   | (arXiv 2024)             | https://arxiv.org/abs/2401.15884 | retrieval quality and filter hallucinated gen.|
+------------------------------------+--------------------------+-----------------------+-----------------------------------------------+
| Automated Triad RAG Evaluation     | Es, James, et al.        | arXiv:2309.15217      | Defined formal metrics for Faithfulness,      |
| (RAGAS Framework)                  | (EACL 2024)              | https://arxiv.org/abs/2309.15217 | Answer Relevance, and Context Precision.      |
+------------------------------------+--------------------------+-----------------------+-----------------------------------------------+
```

### 2. Crawl4AI Web Intelligence & Corpus Extraction
- **Technology Profile:** **Crawl4AI** (`unclecode/crawl4ai`) is an open-source, asynchronous web crawler and scraper designed specifically for AI agents, LLMs, and RAG pipelines.
- **Repository Link:** [github.com/unclecode/crawl4ai](https://github.com/unclecode/crawl4ai)
- **Official Documentation:** [crawl4ai.com](https://crawl4ai.com)

```mermaid
graph LR
    URL["Dynamic University Course URL"] --> Crawler["Crawl4AI (AsyncWebCrawler)"]
    Crawler --> Playwright["Headless Chromium & JS Execution"]
    Playwright --> Cleaner["Heuristic Noise Filter (Strips nav, footers, scripts)"]
    Cleaner --> CleanMD["Clean LLM-Ready Markdown & Tables"]
    CleanMD --> Pipeline["SHA-256 Checksum & Hybrid RAG Ingestion"]
```

### 3. How I Will Use Crawl4AI in this Project:
1. **Dynamic JavaScript Rendering:** Course catalogs and syllabus hubs on modern university sites use client-side frameworks (React, Canvas LMS). I will use Crawl4AI to execute JavaScript asynchronously via headless Playwright, allowing dynamic content to hydrate before extraction.
2. **LLM-Ready Markdown Conversion:** Crawl4AI extracts clean Markdown while stripping away navigation menus, footers, cookie notices, and advertisements, yielding high-signal text for chunking.
3. **Structured Table & Schedule Preservation:** Crawl4AI preserves HTML table structures in Markdown format, ensuring lecture dates and grading weight matrices remain aligned during vector and BM25 indexing.

> **Presenter Talking Point:**  
> *"Our project design is firmly anchored in established literature—from Lewis's original RAG formulation to Cormack's RRF and Yan's CRAG confidence gating. With Crawl4AI, we extend the system's capabilities beyond static PDFs into dynamic web-based academic portals."*

---

### 🎓 Summary Implementation Checklist

```text
=================================================================================================
                            PROJECT PROPOSAL DEFENSE CHECKLIST
=================================================================================================
 [✓] Slide 1: Introduction & Problem Statement (Academic friction, why Ctrl+F & vanilla LLMs fail)
 [✓] Slide 2: Objectives, Aims & Success Criteria (Hybrid search, zero hallucinations, target KPIs)
 [✓] Slide 3: Proposed Methodology & Architecture (FAISS + BM25 + RRF + FlashRank + Evidence Gate)
 [✓] Slide 4: Proposed Technology Stack & Justifications (React Vite, FastAPI, Ollama, Crawl4AI)
 [✓] Slide 5: Phase-Wise Implementation Roadmap (Phase 1 MVP, Phase 2 Production Core, Phase 3 Scale)
 [✓] Slide 6: Literature Review & Crawl4AI (9 peer-reviewed papers with links + web crawler pipeline)
=================================================================================================
```
