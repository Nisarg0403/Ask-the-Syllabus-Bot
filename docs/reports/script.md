# Presentation Speaker Script: Ask-the-Syllabus Bot ⚡
## Slide-by-Slide Defense & Presentation Script (Easy & Spoken English)

> **Project Title:** Ask-the-Syllabus Bot — Production-Grade Academic RAG System  
> **Topic / Domain:** Topic 162 — Retrieval-Augmented Generation (GenAI)  
> **File:** `script.md`  
> **Estimated Presentation Time:** 7 – 10 minutes  
> **Speaking Style:** Confident, clear, conversational, and direct.  

---

## 💡 Quick Tips for Delivery

1. **Speak at a steady pace:** Don't rush through the technical terms. Let the jury absorb the logic.
2. **Focus on the "Why":** Evaluators care most about *why* you chose a hybrid approach and *how* you prevent the AI from lying.
3. **Use the transitions:** Use the transition sentences provided at the end of each slide to smoothly move forward.

---

### Slide 1: Introduction & Problem Statement

**Title on Slide:** *Introduction & Problem Statement: Ask-the-Syllabus Bot*  
**Time:** ~1.5 minutes  

#### 🗣️ What to Say (Word-by-Word Script):

> "Good morning, respected professors and evaluation committee members.
> 
> Today, I am presenting my project: **Ask-the-Syllabus Bot**, an intelligent academic assistant designed using Retrieval-Augmented Generation, or RAG.
> 
> Let us start with the real-world problem that every college student and professor faces.
> 
> Every semester, a student enrolls in 5 to 7 courses. Each course gives out a syllabus, an evaluation guide, or an academic policy handbook. These documents are usually 15 to 45 pages long, filled with exam dates, grading weightages, attendance rules, and project guidelines. In higher education, a syllabus is not just a casual reading document—it is a formal academic contract.
> 
> But finding information inside these documents is frustrating:
> 1. First, students and teaching assistants waste hours manually searching through long PDFs.
> 2. Second, syllabi frequently change mid-semester—dates get moved, project rubrics get updated—and students end up reading outdated copies.
> 3. Third, if a student gets the wrong exam date or misunderstands the grading scheme, the penalty is severe.
> 
> Now, why don't current tools solve this?
> - **Ctrl+F keyword search fails** because students don't always use the exact words written in the PDF. For example, if a student asks *'When is the final viva?'*, but the syllabus calls it *'Capstone Jury Examination'*, Ctrl+F finds nothing.
> - **Standard ChatGPT or Claude fails** because they don't have access to private college PDFs. If you ask them about a course grading policy, they will guess or hallucinate standard internet percentages.
> - **And simple, basic AI chatbots fail** because they often suffer from semantic confusion with course codes like `CS200PS`, and they try to guess an answer even when the question has nothing to do with the syllabus.
> 
> That brings us to what I am setting out to build."

---

#### 🔄 Slide Transition:
> *"Now that we understand the problem, let's look at the core objectives and what I aim to achieve with this project."*

---

### Slide 2: Objectives, Aims & Proposed Success Metrics

**Title on Slide:** *Objectives, Aims & Proposed Success Metrics*  
**Time:** ~1.5 minutes  

#### 🗣️ What to Say (Word-by-Word Script):

> "Moving to Slide 2: My core aim in this project is to build an end-to-end, zero-hallucination academic assistant that can ingest university syllabi and live web portals, perform fast and accurate hybrid search, and stream answers with verified page numbers.
> 
> To achieve this, I have broken the implementation down into six specific engineering goals:
> 
> 1. **Smart Document Ingestion:** The system will parse multi-page PDFs, break them into clean 500-character chunks with page numbers, and calculate a cryptographic SHA-256 fingerprint so we never store duplicate documents.
> 2. **Hybrid Search Engine:** Instead of relying only on AI vectors, I will combine semantic search using FAISS with exact keyword search using BM25. This ensures we never miss specific course codes or acronyms.
> 3. **Cross-Encoder Re-Ranking:** I will add a fast re-ranker called FlashRank that runs on standard CPUs to double-check the most relevant passages before passing them to the language model.
> 4. **An Evidence Confidence Gate:** This is the most crucial safety feature. If a student asks something that is completely missing from the syllabus—like *'What is the professor's home address?'*—the system detects that the relevance score is below 0.25 and refuses to guess. It will cleanly say: *'I couldn't find sufficient evidence in the uploaded documents.'*
> 5. **Citation Verification:** Every time the AI cites a page number, a built-in verification engine will double-check that the cited sentence actually exists on that page.
> 6. **Dynamic Web Scraping with Crawl4AI:** Many universities publish course guidelines directly on websites or portals like Canvas. I will integrate Crawl4AI to automatically crawl and clean these live web pages into markdown.
> 
> For our evaluation criteria, I am aiming for very high standards:
> - Retrieving the right page in the top 5 results at least 95% of the time.
> - A strict 0% false answer rate on out-of-scope questions.
> - And an end-to-end response time under 100 milliseconds on a standard laptop without requiring an expensive GPU."

---

#### 🔄 Slide Transition:
> *"Now, let's look under the hood at the methodology and the step-by-step pipeline I will implement."*

---

### Slide 3: Proposed Methodology & End-to-End Architecture

**Title on Slide:** *Proposed Methodology & Architecture*  
**Time:** ~2 minutes  

#### 🗣️ What to Say (Word-by-Word Script):

> "Here on Slide 3 is the complete architectural blueprint of the proposed system. It works in three clear stages:
> 
> **Stage 1: Ingestion & Hybrid Search**
> When a user uploads a syllabus PDF:
> - The backend checks the file's SHA-256 hash in an SQLite database. If it is already uploaded, we avoid duplicate indexing. If it is an updated version, we increment the version to v2.
> - We split the text into 500-character chunks with 100 characters of overlap so we don't break sentences in half.
> - When a student asks a question, we search two engines at the same time:
>   - **FAISS (Dense Semantic Search):** Understands the meaning and synonyms.
>   - **BM25 (Sparse Keyword Search):** Matches exact codes like `GENAI_JURY` or `CS200PS`.
> - Then, we fuse their rankings together using an algorithm called **Reciprocal Rank Fusion (RRF)**. This gives us the top 10 best matching passages without worrying about score scaling issues.
> 
> **Stage 2: Re-Ranking and the Evidence Gate**
> - The top 10 passages are passed to **FlashRank**, a lightweight cross-encoder model running on the CPU. It compares the question and each passage together to give an exact confidence score.
> - Next comes our **Evidence Confidence Gate**: We check if the highest score meets our threshold of 0.25.
> - If the score is lower than 0.25, the system immediately stops and triggers **Deterministic Abstention**. It does not call the LLM, which saves compute and completely eliminates hallucinations.
> 
> **Stage 3: LLM Synthesis & Citation Verification**
> - If the evidence is strong, the chunks are inserted into a prompt protected with guardrails called `UNTRUSTED DOCUMENT CONTEXT` so nobody can inject malicious prompts through the PDF.
> - Our local model, **Qwen3:8B via Ollama**, synthesizes the answer.
> - As tokens stream back, our **Citation Verification Engine** reads every `[Source: file, Page: X]` tag and confirms that the text really came from that page.
> - Finally, the verified text streams directly to the React frontend using Server-Sent Events with almost zero delay."

---

#### 🔄 Slide Transition:
> *"To bring this methodology to life, I carefully selected each tool in the technology stack. Let's look at that next."*

---

### Slide 4: Proposed Technology Stack & Architectural Justifications

**Title on Slide:** *Proposed Technology Stack & Architectural Justifications*  
**Time:** ~1.5 minutes  

#### 🗣️ What to Say (Word-by-Word Script):

> "On Slide 4, you can see the complete technology stack and the engineering reasoning behind every choice:
> 
> 1. **Frontend:** I am using **React 18 with Vite and Tailwind CSS**. This ensures a fast, responsive user interface with an interactive citation drawer and dark/light mode.
> 2. **Backend API:** Built with **FastAPI and Uvicorn**. FastAPI handles asynchronous requests effortlessly and supports Server-Sent Events (SSE) so users see tokens appear instantly on their screen.
> 3. **Dense Vector Search:** I chose **FAISS CPU with all-MiniLM-L6-v2 embeddings**. It produces 384-dimensional vectors and provides sub-millisecond similarity search right on a laptop.
> 4. **Sparse Lexical Search:** I picked **Rank-BM25**. Why both? Because vector search is great for concepts, but BM25 is unbeatable for exact terms, course numbers, and faculty names. Combining them gives us 100% coverage.
> 5. **Re-Ranker:** Instead of heavy PyTorch models that require several gigabytes of GPU memory, I am using **FlashRank with TinyBERT**. It runs using ONNX Runtime on the CPU and re-ranks passages in under 35 milliseconds.
> 6. **Local LLM Engine:** I chose **Ollama running Qwen3:8B**. Why local instead of OpenAI? First, privacy: university policy documents and faculty contacts should not be sent to external cloud servers. Second, cost: running Ollama locally is completely free and requires zero subscription APIs.
> 7. **Web Scraping:** I selected **Crawl4AI**. Unlike basic scraping libraries like BeautifulSoup, Crawl4AI uses a headless browser to execute JavaScript on modern university web portals and returns clean, LLM-ready markdown."

---

#### 🔄 Slide Transition:
> *"Now, let's review how this project will be planned and executed in three structured phases."*

---

### Slide 5: Phase-Wise Implementation Roadmap (Phases 1, 2, 3)

**Title on Slide:** *Phase-Wise Implementation Roadmap*  
**Time:** ~1.5 minutes  

#### 🗣️ What to Say (Word-by-Word Script):

> "Slide 5 outlines the implementation plan, divided into three distinct phases:
> 
> **Phase 1: Foundation & Baseline MVP**
> - In this initial phase, the goal is to build a working proof-of-concept.
> - I will set up PDF text extraction using PyPDF, implement character chunking, generate MiniLM embeddings, and store them in FAISS.
> - I will connect FastAPI to local Ollama and build a simple React chat interface.
> - *The purpose of Phase 1 is to validate basic document question-answering.*
> 
> **Phase 2: Hybrid Search & Anti-Hallucination Core**
> - In Phase 2, I will tackle the limitations of basic RAG to make the system production-grade.
> - I will add the BM25 sparse index and implement Reciprocal Rank Fusion to merge semantic and keyword search.
> - I will integrate FlashRank for re-ranking and implement the Evidence Confidence Gate at threshold 0.25 to prevent hallucinations.
> - I will also build the SHA-256 document registry in SQLite to track file versions (`v1` to `v2`) and add background asynchronous job processing so big PDFs don't freeze the app.
> - *Phase 2 turns a prototype into a reliable, enterprise-grade system.*
> 
> **Phase 3: Autonomous Web Crawling, Multi-Modal & Scaling**
> - In Phase 3, I plan to expand beyond static PDFs.
> - I will integrate Crawl4AI so students can simply paste a university course URL and automatically scrape the live syllabus into the vector store.
> - I will add layout-aware table extraction using `pdfplumber` to handle complex exam schedules and grading tables without breaking rows and columns.
> - Finally, I will enable multi-course comparisons—such as asking the bot to compare the attendance policies of two different courses."

---

#### 🔄 Slide Transition:
> *"Finally, let us look at the academic literature that backs this design and how Crawl4AI powers our web intelligence."*

---

### Slide 6: Literature Review & Crawl4AI Web Intelligence

**Title on Slide:** *Literature Review & Crawl4AI Web Intelligence*  
**Time:** ~1.5 minutes  

#### 🗣️ What to Say (Word-by-Word Script):

> "On our final slide, Slide 6, you can see the foundational literature that supports this project:
> 
> Every architectural decision in this project is based on published, peer-reviewed computer science research:
> 1. **Lewis et al. (NeurIPS 2020)** introduced the original concept of RAG, showing that external non-parametric retrieval stops language models from hallucinating.
> 2. **Robertson & Zaragoza (2009)** formulated the BM25 probabilistic framework, which is the gold standard for keyword matching.
> 3. **Cormack et al. (ACM SIGIR 2009)** invented Reciprocal Rank Fusion (RRF), proving that combining search rankings outperforms complex score normalization.
> 4. **Reimers & Gurevych (EMNLP 2019)** created Sentence-BERT, enabling fast and semantically rich sentence embeddings.
> 5. **Nogueira & Cho (2019)** proved that cross-encoder passage re-ranking dramatically boosts top-position search accuracy.
> 6. **Yan et al. (2024)** introduced Corrective RAG (CRAG), which validates our idea of using confidence thresholds to trigger safe abstention.
> 
> **Now, how does Crawl4AI fit into this?**
> - Crawl4AI is a modern, open-source crawler built specifically for AI pipelines.
> - University course websites today use dynamic JavaScript frameworks like React, Angular, or Canvas LMS. Standard scraping tools fail on these sites because they only see blank HTML.
> - Crawl4AI launches a headless Chromium browser using Playwright, lets the page load completely, strips away banners, cookie notices, and navigation menus, and outputs pure, clean Markdown with preserved tables.
> - In this project, Crawl4AI serves as our live data bridge, allowing the bot to ingest active university websites and course catalogs seamlessly.
> 
> To conclude: **Ask-the-Syllabus Bot** is designed to transform confusing, lengthy academic documents into an instant, trustworthy, and mathematically verified assistant.
> 
> Thank you, and I am now ready for your questions."

---

## 🎯 Bonus: Likely Jury Questions & How to Answer Easily

Here are the top 5 questions the examination committee is most likely to ask, along with simple, bulletproof answers:

---

### Question 1: *"Why do you need both FAISS and BM25? Isn't vector search alone enough?"*
> **Your Answer:**  
> *"Vector search is great at understanding concepts and synonyms, but it often struggles with exact alphanumeric strings like course codes—for example, `CS200PS` or `GENAI_JURY_DATES`. BM25 is an exact keyword matching algorithm that guarantees 100% precision for specific terms. By combining both with Reciprocal Rank Fusion (RRF), we get the semantic understanding of vectors without losing exact keyword precision."*

---

### Question 2: *"How do you guarantee that the model will not hallucinate if the syllabus doesn't contain the answer?"*
> **Your Answer:**  
> *"We implement a dual safety barrier. First, after our FlashRank cross-encoder reranks the retrieved passages, it produces a relevance confidence score. If the highest score is below our calibrated threshold of 0.25, the system trips an Evidence Gate and triggers deterministic abstention. The LLM is never even called, so it is mathematically impossible for it to guess. Second, if an answer is generated, our Citation Verifier audits every cited page claim against the actual text before showing it to the student."*

---

### Question 3: *"Why run Ollama locally instead of just calling OpenAI's GPT-4 API?"*
> **Your Answer:**  
> *"There are two major reasons: privacy and cost. In an educational institution, syllabi contain internal policies, unreleased exam dates, and faculty contact info that should not leave the university network. Running Qwen3:8B locally via Ollama ensures complete data privacy, works offline, and costs zero dollars in API subscription fees."*

---

### Question 4: *"Why do you need Crawl4AI when Python already has BeautifulSoup?"*
> **Your Answer:**  
> *"BeautifulSoup is an HTML parser, but it cannot run JavaScript. Most university portals, course hubs, and Learning Management Systems like Canvas or Blackboard render their content dynamically using JavaScript. Crawl4AI runs an asynchronous headless browser using Playwright, waits for the dynamic schedule and tables to render, and cleans the text into LLM-ready markdown automatically."*

---

### Question 5: *"What happens if a professor uploads a revised version of the syllabus midway through the semester?"*
> **Your Answer:**  
> *"Our ingestion engine computes an SHA-256 hash of the uploaded PDF and checks our SQLite registry. If the file has the same course title but a different cryptographic hash, the system registers it as an incremental update (`version 2`), updates the vector index, and maintains an audit log so students always query the latest official version."*
