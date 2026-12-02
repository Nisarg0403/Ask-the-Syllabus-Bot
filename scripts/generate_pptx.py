import sys
import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

def create_deck():
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6] # blank layout

    # Color Palette: Modern Deep Navy & Cyan/Teal Tech Aesthetic
    COLOR_BG = RGBColor(11, 19, 43)          # Dark Slate Navy
    COLOR_CARD = RGBColor(28, 37, 65)        # Card surface
    COLOR_CARD_BORDER = RGBColor(58, 80, 107)# Subtle card border
    COLOR_ACCENT = RGBColor(79, 209, 197)    # Bright Cyan/Teal
    COLOR_ACCENT_ALT = RGBColor(99, 179, 237)# Light Blue
    COLOR_TEXT_PRIMARY = RGBColor(255, 255, 255) # Pure White
    COLOR_TEXT_MUTED = RGBColor(203, 213, 225)   # Light Gray/Slate
    COLOR_TAG_BG = RGBColor(19, 47, 76)      # Tag Pill Background

    def set_slide_background(slide):
        bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, prs.slide_width, prs.slide_height)
        bg.fill.solid()
        bg.fill.fore_color.rgb = COLOR_BG
        bg.line.fill.background()
        return bg

    def add_header(slide, slide_num, title, subtitle):
        # Header Box
        header_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.4), Inches(11.733), Inches(0.9))
        tf = header_box.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0

        p0 = tf.paragraphs[0]
        p0.text = f"SLIDE {slide_num}  |  {title.upper()}"
        p0.font.size = Pt(12)
        p0.font.bold = True
        p0.font.color.rgb = COLOR_ACCENT

        p1 = tf.add_paragraph()
        p1.text = subtitle
        p1.font.size = Pt(22)
        p1.font.bold = True
        p1.font.color.rgb = COLOR_TEXT_PRIMARY

    def add_card(slide, left, top, width, height, title="", border=True):
        card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
        card.fill.solid()
        card.fill.fore_color.rgb = COLOR_CARD
        if border:
            card.line.color.rgb = COLOR_CARD_BORDER
            card.line.width = Pt(1.5)
        else:
            card.line.fill.background()
        
        if title:
            tb = slide.shapes.add_textbox(left + Inches(0.25), top + Inches(0.2), width - Inches(0.5), Inches(0.45))
            tf = tb.text_frame
            tf.word_wrap = True
            tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
            p = tf.paragraphs[0]
            p.text = title
            p.font.size = Pt(15)
            p.font.bold = True
            p.font.color.rgb = COLOR_ACCENT
        return card

    # =========================================================================
    # SLIDE 1: Introduction & Problem Statement
    # =========================================================================
    s1 = prs.slides.add_slide(blank_layout)
    set_slide_background(s1)
    add_header(s1, "1", "Introduction & Problem Statement", "Ask-the-Syllabus Bot: Mitigating Academic Information Friction")
    
    # Left Column: The Problem & Academic Context
    add_card(s1, Inches(0.8), Inches(1.5), Inches(5.6), Inches(5.4), "1. The Academic Information Dilemma")
    tb1 = s1.shapes.add_textbox(Inches(1.05), Inches(2.1), Inches(5.1), Inches(4.6))
    tf1 = tb1.text_frame
    tf1.word_wrap = True
    
    items1 = [
        ("Institutional Contracts: ", "Course syllabi and policy manuals span 15-45 pages each. In any term, students and faculty balance 5-7 courses with complex grading rubrics and attendance policies."),
        ("Information Friction: ", "Critical details (exam schedules, late penalties, office hours) are deeply nested, creating search bottlenecks and repetitive faculty inquiries."),
        ("Mid-Term Policy Drift: ", "Syllabi are frequently revised mid-semester, leaving students with stale local PDFs that conflict with active institutional portals."),
        ("High Cost of Errors: ", "In higher education, hallucinating an exam date or grading weightage leads to severe academic and administrative penalties.")
    ]
    for i, (bold, txt) in enumerate(items1):
        p = tf1.paragraphs[0] if i == 0 else tf1.add_paragraph()
        p.space_after = Pt(12)
        r1 = p.add_run()
        r1.text = "• " + bold
        r1.font.bold = True
        r1.font.size = Pt(13)
        r1.font.color.rgb = COLOR_ACCENT_ALT
        r2 = p.add_run()
        r2.text = txt
        r2.font.size = Pt(12.5)
        r2.font.color.rgb = COLOR_TEXT_MUTED

    # Right Column: Why Existing Solutions Fail & The Proposed System
    add_card(s1, Inches(6.8), Inches(1.5), Inches(5.7), Inches(5.4), "2. Why Existing Solutions Fail")
    tb2 = s1.shapes.add_textbox(Inches(7.05), Inches(2.1), Inches(5.2), Inches(4.6))
    tf2 = tb2.text_frame
    tf2.word_wrap = True
    
    items2 = [
        ("Keyword Search (Ctrl+F): ", "Purely syntactic. Fails completely when queries use natural language or synonyms (e.g., 'final viva' vs. 'capstone jury schedule')."),
        ("Commercial LLMs (ChatGPT): ", "Zero awareness of private institutional documents; prone to confident hallucinations on specific grading percentages."),
        ("Naive Single-Vector RAG: ", "Suffers semantic drift on alphanumeric course codes ('CS200PS') and lacks confidence thresholds, forcing ungrounded answers on out-of-scope queries."),
        ("Proposed Solution: ", "A production-grade Hybrid RAG assistant (FAISS + BM25 + FlashRank) with an evidence confidence gate and verified page-level citations.")
    ]
    for i, (bold, txt) in enumerate(items2):
        p = tf2.paragraphs[0] if i == 0 else tf2.add_paragraph()
        p.space_after = Pt(12)
        r1 = p.add_run()
        r1.text = "• " + bold
        r1.font.bold = True
        r1.font.size = Pt(13)
        r1.font.color.rgb = COLOR_ACCENT_ALT
        r2 = p.add_run()
        r2.text = txt
        r2.font.size = Pt(12.5)
        r2.font.color.rgb = COLOR_TEXT_MUTED

    # Notes
    s1.notes_slide.notes_text_frame.text = (
        "Presenter Notes for Slide 1:\n"
        "- Emphasize that course syllabi are legally binding contracts in higher education.\n"
        "- Explain why simple Ctrl+F fails (vocabulary mismatch) and why standard AI models hallucinate policies.\n"
        "- Introduce Ask-the-Syllabus Bot as a strict, grounded academic assistant."
    )

    # =========================================================================
    # SLIDE 2: Objectives, Aims & Proposed Success Metrics
    # =========================================================================
    s2 = prs.slides.add_slide(blank_layout)
    set_slide_background(s2)
    add_header(s2, "2", "Objectives & Strategic Aims", "Engineering Objectives, Deliverables & Proposed Success Metrics")

    # Left Column: Specific Objectives
    add_card(s2, Inches(0.8), Inches(1.5), Inches(6.0), Inches(5.4), "1. Specific Engineering Objectives")
    tb_obj = s2.shapes.add_textbox(Inches(1.05), Inches(2.1), Inches(5.5), Inches(4.6))
    tf_obj = tb_obj.text_frame
    tf_obj.word_wrap = True

    objs = [
        ("Page-Aware Ingestion: ", "Build robust PDF extraction with recursive character chunking (500/100) and SHA-256 deduplication and SQLite versioning (v1 -> v2)."),
        ("Hybrid Retrieval Core: ", "Combine dense vector search (all-MiniLM-L6-v2 in FAISS) with sparse lexical search (Okapi BM25) fused via Reciprocal Rank Fusion (k=60)."),
        ("Cross-Encoder Re-Ranking: ", "Integrate FlashRank (TinyBERT) on CPU for deep token-to-token cross-attention within a low latency budget."),
        ("Evidence Confidence Gate: ", "Implement a calibrated confidence threshold (tau = 0.25) to intercept out-of-scope questions and deterministically abstain."),
        ("Citation Verification Engine: ", "Audit all generated [Source: file, Page: X] citations against actual retrieved source chunks before display."),
        ("Dynamic Web Harvesting: ", "Integrate Crawl4AI to scrape dynamic JS university syllabus portals into clean, LLM-ready Markdown.")
    ]
    for i, (bold, txt) in enumerate(objs):
        p = tf_obj.paragraphs[0] if i == 0 else tf_obj.add_paragraph()
        p.space_after = Pt(8)
        r1 = p.add_run()
        r1.text = "• " + bold
        r1.font.bold = True
        r1.font.size = Pt(12)
        r1.font.color.rgb = COLOR_ACCENT_ALT
        r2 = p.add_run()
        r2.text = txt
        r2.font.size = Pt(11.5)
        r2.font.color.rgb = COLOR_TEXT_MUTED

    # Right Column: Proposed Target Criteria Table
    add_card(s2, Inches(7.1), Inches(1.5), Inches(5.4), Inches(5.4), "2. Proposed Evaluation Framework")
    
    # Table of Target Metrics
    rows = 7
    cols = 2
    table_shape = s2.shapes.add_table(rows, cols, Inches(7.3), Inches(2.2), Inches(5.0), Inches(4.4))
    table = table_shape.table
    table.columns[0].width = Inches(2.3)
    table.columns[1].width = Inches(2.7)

    headers = ["Evaluation Dimension", "Target Success Criteria"]
    for j, h in enumerate(headers):
        cell = table.cell(0, j)
        cell.fill.solid()
        cell.fill.fore_color.rgb = COLOR_TAG_BG
        cell.text_frame.word_wrap = True
        p = cell.text_frame.paragraphs[0]
        p.text = h
        p.font.bold = True
        p.font.size = Pt(11.5)
        p.font.color.rgb = COLOR_ACCENT

    data = [
        ("Retrieval Recall@5", ">= 95% relevant passages in Top-5"),
        ("Mean Reciprocal Rank", "MRR >= 0.80 for top-rank positioning"),
        ("Ranking Quality", "nDCG@5 >= 0.85 across test queries"),
        ("Hallucination Rate", "0.00% false answers on out-of-scope queries"),
        ("Abstention Accuracy", ">= 95% correct abstention on unknowns"),
        ("End-to-End Latency", "P95 retrieval & ranking < 100 ms on CPU")
    ]
    for i, (dim, crit) in enumerate(data):
        cell_a = table.cell(i+1, 0)
        cell_b = table.cell(i+1, 1)
        for c in (cell_a, cell_b):
            c.fill.solid()
            c.fill.fore_color.rgb = COLOR_CARD
            c.text_frame.word_wrap = True
        
        pa = cell_a.text_frame.paragraphs[0]
        pa.text = dim
        pa.font.size = Pt(10.5)
        pa.font.bold = True
        pa.font.color.rgb = COLOR_TEXT_PRIMARY

        pb = cell_b.text_frame.paragraphs[0]
        pb.text = crit
        pb.font.size = Pt(10.5)
        pb.font.color.rgb = COLOR_TEXT_MUTED

    s2.notes_slide.notes_text_frame.text = (
        "Presenter Notes for Slide 2:\n"
        "- Frame all metrics as rigorous target criteria and success measures I plan to achieve.\n"
        "- Highlight the zero-hallucination mandate and deterministic abstention threshold."
    )

    # =========================================================================
    # SLIDE 3: Proposed Methodology & End-to-End Architecture
    # =========================================================================
    s3 = prs.slides.add_slide(blank_layout)
    set_slide_background(s3)
    add_header(s3, "3", "Proposed Methodology & Architecture", "End-to-End Multi-Stage Retrieval, Reranking & Verification Pipeline")

    # Step 1-3 Ingestion & Hybrid Search
    add_card(s3, Inches(0.8), Inches(1.5), Inches(3.7), Inches(5.4), "1. Ingestion & Hybrid Search")
    tb_m1 = s3.shapes.add_textbox(Inches(1.0), Inches(2.1), Inches(3.3), Inches(4.6))
    tf_m1 = tb_m1.text_frame
    tf_m1.word_wrap = True
    p1_items = [
        ("PDF Ingestion & SHA-256: ", "Extract text page-by-page. Compute SHA-256 hash to eliminate duplicate vectors and increment versions in SQLite."),
        ("Recursive Chunking: ", "Chunk text (500 chars, 100 overlap) with page metadata tags."),
        ("Dual Hybrid Search: ", "Parallel execution of FAISS (dense 384-dim semantic embeddings) and Rank-BM25 (sparse lexical exact match)."),
        ("RRF Fusion Formula: ", "Fuse dense and sparse ranks without score scale mismatch:\nRRF(d) = Σ 1 / (60 + rank_i(d))")
    ]
    for i, (b, t) in enumerate(p1_items):
        p = tf_m1.paragraphs[0] if i == 0 else tf_m1.add_paragraph()
        p.space_after = Pt(10)
        r1 = p.add_run()
        r1.text = "• " + b
        r1.font.bold = True
        r1.font.size = Pt(11.5)
        r1.font.color.rgb = COLOR_ACCENT_ALT
        r2 = p.add_run()
        r2.text = t
        r2.font.size = Pt(11)
        r2.font.color.rgb = COLOR_TEXT_MUTED

    # Step 2: Cross-Encoder & Evidence Gate
    add_card(s3, Inches(4.8), Inches(1.5), Inches(3.7), Inches(5.4), "2. Rerank & Evidence Gate")
    tb_m2 = s3.shapes.add_textbox(Inches(5.0), Inches(2.1), Inches(3.3), Inches(4.6))
    tf_m2 = tb_m2.text_frame
    tf_m2.word_wrap = True
    p2_items = [
        ("FlashRank Cross-Encoder: ", "Execute ms-marco-TinyBERT on CPU to evaluate full bidirectional cross-attention across Top-10 fused candidates."),
        ("Evidence Confidence Gate: ", "Inspect maximum candidate relevance score S_max against empirical threshold tau = 0.25."),
        ("Deterministic Abstention: ", "If S_max < 0.25, halt LLM generation immediately and output: 'I couldn't find sufficient evidence in the uploaded documents.'"),
        ("Safety Benefit: ", "Protects students from plausible hallucinations on out-of-scope questions.")
    ]
    for i, (b, t) in enumerate(p2_items):
        p = tf_m2.paragraphs[0] if i == 0 else tf_m2.add_paragraph()
        p.space_after = Pt(10)
        r1 = p.add_run()
        r1.text = "• " + b
        r1.font.bold = True
        r1.font.size = Pt(11.5)
        r1.font.color.rgb = COLOR_ACCENT_ALT
        r2 = p.add_run()
        r2.text = t
        r2.font.size = Pt(11)
        r2.font.color.rgb = COLOR_TEXT_MUTED

    # Step 3: Synthesis & Verification
    add_card(s3, Inches(8.8), Inches(1.5), Inches(3.7), Inches(5.4), "3. LLM Synthesis & Verification")
    tb_m3 = s3.shapes.add_textbox(Inches(9.0), Inches(2.1), Inches(3.3), Inches(4.6))
    tf_m3 = tb_m3.text_frame
    tf_m3.word_wrap = True
    p3_items = [
        ("Prompt Guardrails: ", "Inject retrieved chunks into strict <<<UNTRUSTED DOCUMENT CONTEXT>>> block to prevent prompt injection."),
        ("Local LLM (Qwen3:8B): ", "Perform zero-cost, private streaming inference via Ollama on local hardware."),
        ("Citation Verification: ", "Regex parser intercepts [Source: file, Page: X] citations and validates tokens against raw context chunks."),
        ("Real-Time SSE Stream: ", "Tokens and verified source citations stream to the React UI with sub-150ms First-Token Latency (TTFT).")
    ]
    for i, (b, t) in enumerate(p3_items):
        p = tf_m3.paragraphs[0] if i == 0 else tf_m3.add_paragraph()
        p.space_after = Pt(10)
        r1 = p.add_run()
        r1.text = "• " + b
        r1.font.bold = True
        r1.font.size = Pt(11.5)
        r1.font.color.rgb = COLOR_ACCENT_ALT
        r2 = p.add_run()
        r2.text = t
        r2.font.size = Pt(11)
        r2.font.color.rgb = COLOR_TEXT_MUTED

    s3.notes_slide.notes_text_frame.text = (
        "Presenter Notes for Slide 3:\n"
        "- Walk through the 3 architectural pillars: Ingestion/Search, Rerank/Gate, and Synthesis/Verification.\n"
        "- Highlight the mathematical formula for RRF and the dual safety gate mechanism."
    )

    # =========================================================================
    # SLIDE 4: Proposed Technology Stack & Architectural Justifications
    # =========================================================================
    s4 = prs.slides.add_slide(blank_layout)
    set_slide_background(s4)
    add_header(s4, "4", "Proposed Technology Stack", "Architectural Blueprint & Technology Selection Justifications")

    # Left: Technology Stack Table
    add_card(s4, Inches(0.8), Inches(1.5), Inches(6.0), Inches(5.4), "1. Proposed Technology Matrix")
    
    rows = 9
    cols = 2
    table_shape4 = s4.shapes.add_table(rows, cols, Inches(1.0), Inches(2.2), Inches(5.6), Inches(4.4))
    t4 = table_shape4.table
    t4.columns[0].width = Inches(2.0)
    t4.columns[1].width = Inches(3.6)

    h4 = ["System Layer", "Technology Choice & Role"]
    for j, h in enumerate(h4):
        c = t4.cell(0, j)
        c.fill.solid()
        c.fill.fore_color.rgb = COLOR_TAG_BG
        p = c.text_frame.paragraphs[0]
        p.text = h
        p.font.bold = True
        p.font.size = Pt(11)
        p.font.color.rgb = COLOR_ACCENT

    stack_data = [
        ("Frontend Client", "React 18 + Vite (Fast Single-Page App)"),
        ("Backend Framework", "FastAPI + Uvicorn (Async REST & SSE Gateway)"),
        ("Dense Embeddings", "all-MiniLM-L6-v2 (384-dim semantic space)"),
        ("Vector Search", "FAISS CPU (Fast Approximate Nearest Neighbor)"),
        ("Sparse Search", "Rank-BM25 (Exact course code & acronym match)"),
        ("Cross-Encoder", "FlashRank TinyBERT (ONNX CPU re-ranking)"),
        ("Local Generator", "Ollama / Qwen3:8B (Private, on-premise LLM)"),
        ("Web Crawler", "Crawl4AI (Dynamic JS university portal crawler)")
    ]
    for i, (layer, tech) in enumerate(stack_data):
        ca = t4.cell(i+1, 0)
        cb = t4.cell(i+1, 1)
        for c in (ca, cb):
            c.fill.solid()
            c.fill.fore_color.rgb = COLOR_CARD
            c.text_frame.word_wrap = True
        
        pa = ca.text_frame.paragraphs[0]
        pa.text = layer
        pa.font.size = Pt(10)
        pa.font.bold = True
        pa.font.color.rgb = COLOR_TEXT_PRIMARY

        pb = cb.text_frame.paragraphs[0]
        pb.text = tech
        pb.font.size = Pt(10)
        pb.font.color.rgb = COLOR_TEXT_MUTED

    # Right: Architectural Justifications
    add_card(s4, Inches(7.1), Inches(1.5), Inches(5.4), Inches(5.4), "2. Architectural Justifications")
    tb_j = s4.shapes.add_textbox(Inches(7.35), Inches(2.1), Inches(4.9), Inches(4.6))
    tf_j = tb_j.text_frame
    tf_j.word_wrap = True

    justifications = [
        ("Why FAISS + BM25? ", "Dense vectors miss exact alphanumeric tokens ('CS200PS'). BM25 provides 100% lexical precision; combining them via RRF eliminates blindspots without expensive cloud vector stores."),
        ("Why FlashRank over PyTorch? ", "Standard PyTorch cross-encoders require heavy multi-gigabyte runtimes and GPU memory. FlashRank uses quantized ONNX TinyBERT on CPU, re-ranking in <35ms."),
        ("Why Local Ollama (Qwen3:8B)? ", "Academic syllabi contain faculty contacts and proprietary policies. Local Ollama ensures zero cloud data egress and complete student privacy at zero cost."),
        ("Why Crawl4AI for Web Scraping? ", "University course catalogs use client-rendered SPAs (React/Canvas LMS). Crawl4AI executes JS via headless Playwright and yields clean Markdown tables.")
    ]
    for i, (b, t) in enumerate(justifications):
        p = tf_j.paragraphs[0] if i == 0 else tf_j.add_paragraph()
        p.space_after = Pt(10)
        r1 = p.add_run()
        r1.text = "• " + b
        r1.font.bold = True
        r1.font.size = Pt(11.5)
        r1.font.color.rgb = COLOR_ACCENT_ALT
        r2 = p.add_run()
        r2.text = t
        r2.font.size = Pt(11)
        r2.font.color.rgb = COLOR_TEXT_MUTED

    s4.notes_slide.notes_text_frame.text = (
        "Presenter Notes for Slide 4:\n"
        "- Explain why each technology was picked based on latency, privacy, and correctness.\n"
        "- Highlight that the entire proposed system runs locally with zero external API expenses."
    )

    # =========================================================================
    # SLIDE 5: Phase-Wise Implementation Roadmap (Phases 1, 2, 3)
    # =========================================================================
    s5 = prs.slides.add_slide(blank_layout)
    set_slide_background(s5)
    add_header(s5, "5", "Phase-Wise Implementation Roadmap", "Three-Tier Phased Roadmap: From Baseline MVP to Dynamic Web Scalability")

    phases = [
        ("Phase 1: Foundation (MVP)", Inches(0.8), [
            ("Core Goal: ", "Build an initial proof-of-concept pipeline to validate basic RAG mechanics."),
            ("PDF Text Ingestion: ", "Extract text page-by-page with PyPDF; recursive character chunking (500/100)."),
            ("Dense Indexing: ", "Embed chunks via sentence-transformers/all-MiniLM-L6-v2 into FAISS vector index."),
            ("Local Generation: ", "Connect FastAPI to local Ollama (Qwen3:8B) and build single-turn React chat UI.")
        ]),
        ("Phase 2: Hybrid & Anti-Hallucination", Inches(4.8), [
            ("Core Goal: ", "Harden retrieval accuracy, eliminate hallucinations, and enforce citations."),
            ("Sparse BM25 & RRF: ", "Add BM25 sparse index and implement Reciprocal Rank Fusion (k=60)."),
            ("FlashRank Cross-Encoder: ", "Re-score fused candidates using TinyBERT cross-attention."),
            ("Evidence Gate (tau=0.25): ", "Deterministic abstention when retrieval confidence is insufficient."),
            ("SHA-256 Registry: ", "SQLite ledger for deduplication, versioning, and async ingestion jobs.")
        ]),
        ("Phase 3: Web Crawling & Scale", Inches(8.8), [
            ("Core Goal: ", "Scale beyond static PDFs to dynamic web portals and multi-modal schedules."),
            ("Crawl4AI Live Ingestion: ", "Scrape dynamic JS university course hubs and catalogs into clean Markdown."),
            ("Table Extraction: ", "Preserve complex schedule matrices and grade tables via pdfplumber."),
            ("Cross-Course Reasoning: ", "Comparative policy synthesis across multiple course syllabi."),
            ("CI/CD Regression Suite: ", "Continuous evaluation pipeline to maintain retrieval quality.")
        ])
    ]

    for title, left_pos, items in phases:
        add_card(s5, left_pos, Inches(1.5), Inches(3.7), Inches(5.4), title)
        tb_p = s5.shapes.add_textbox(left_pos + Inches(0.2), Inches(2.1), Inches(3.3), Inches(4.6))
        tf_p = tb_p.text_frame
        tf_p.word_wrap = True
        for i, (b, t) in enumerate(items):
            p = tf_p.paragraphs[0] if i == 0 else tf_p.add_paragraph()
            p.space_after = Pt(10)
            r1 = p.add_run()
            r1.text = "• " + b
            r1.font.bold = True
            r1.font.size = Pt(11.5)
            r1.font.color.rgb = COLOR_ACCENT_ALT
            r2 = p.add_run()
            r2.text = t
            r2.font.size = Pt(11)
            r2.font.color.rgb = COLOR_TEXT_MUTED

    s5.notes_slide.notes_text_frame.text = (
        "Presenter Notes for Slide 5:\n"
        "- Explain the phased engineering progression: Phase 1 validates baseline viability.\n"
        "- Phase 2 solves academic reliability with hybrid search and evidence gating.\n"
        "- Phase 3 extends the system to dynamic web portals via Crawl4AI."
    )

    # =========================================================================
    # SLIDE 6: Literature Review & Crawl4AI Web Intelligence
    # =========================================================================
    s6 = prs.slides.add_slide(blank_layout)
    set_slide_background(s6)
    add_header(s6, "6", "Literature Review & Crawl4AI", "Foundational Academic Papers & Autonomous Web Intelligence")

    # Left: Literature Review Table
    add_card(s6, Inches(0.8), Inches(1.5), Inches(6.5), Inches(5.4), "1. Academic Foundations & Literature")
    
    rows = 7
    cols = 3
    table_shape6 = s6.shapes.add_table(rows, cols, Inches(1.0), Inches(2.2), Inches(6.1), Inches(4.4))
    t6 = table_shape6.table
    t6.columns[0].width = Inches(1.8)
    t6.columns[1].width = Inches(2.2)
    t6.columns[2].width = Inches(2.1)

    h6 = ["Research Area", "Paper / Authors", "Key Contribution to Project"]
    for j, h in enumerate(h6):
        c = t6.cell(0, j)
        c.fill.solid()
        c.fill.fore_color.rgb = COLOR_TAG_BG
        p = c.text_frame.paragraphs[0]
        p.text = h
        p.font.bold = True
        p.font.size = Pt(10.5)
        p.font.color.rgb = COLOR_ACCENT

    lit_data = [
        ("Foundational RAG", "Lewis et al., 2020\n(arXiv:2005.11401)", "Non-parametric vector memory for factual grounding"),
        ("Probabilistic IR", "Robertson & Zaragoza, 2009\n(Cambridge Report)", "BM25 term saturation & length normalization"),
        ("Rank Fusion (RRF)", "Cormack et al., 2009\n(ACM SIGIR 2009)", "Rank-based reciprocal fusion without score tuning"),
        ("Sentence-BERT", "Reimers & Gurevych, 2019\n(EMNLP 2019)", "Siamese networks for dense semantic embeddings"),
        ("Passage Reranking", "Nogueira & Cho, 2019\n(arXiv:1901.04085)", "Cross-attention deep Transformer reranking"),
        ("Corrective RAG", "Yan et al., 2024\n(arXiv:2401.15884)", "Confidence thresholds to trigger abstention")
    ]
    for i, (area, auth, cont) in enumerate(lit_data):
        ca = t6.cell(i+1, 0)
        cb = t6.cell(i+1, 1)
        cc = t6.cell(i+1, 2)
        for c in (ca, cb, cc):
            c.fill.solid()
            c.fill.fore_color.rgb = COLOR_CARD
            c.text_frame.word_wrap = True
        
        pa = ca.text_frame.paragraphs[0]
        pa.text = area
        pa.font.size = Pt(9.5)
        pa.font.bold = True
        pa.font.color.rgb = COLOR_TEXT_PRIMARY

        pb = cb.text_frame.paragraphs[0]
        pb.text = auth
        pb.font.size = Pt(9.5)
        pb.font.color.rgb = COLOR_ACCENT_ALT

        pc = cc.text_frame.paragraphs[0]
        pc.text = cont
        pc.font.size = Pt(9.5)
        pc.font.color.rgb = COLOR_TEXT_MUTED

    # Right: Crawl4AI Web Intelligence Card
    add_card(s6, Inches(7.5), Inches(1.5), Inches(5.0), Inches(5.4), "2. Crawl4AI Web Intelligence")
    tb_c4ai = s6.shapes.add_textbox(Inches(7.75), Inches(2.1), Inches(4.5), Inches(4.6))
    tf_c4ai = tb_c4ai.text_frame
    tf_c4ai.word_wrap = True

    c4ai_items = [
        ("What is Crawl4AI? ", "Open-source, asynchronous web crawler and scraper built specifically for LLMs and RAG pipelines (github.com/unclecode/crawl4ai)."),
        ("Headless JS Execution: ", "Modern university course hubs use client-rendered SPAs (React, Canvas LMS). Crawl4AI executes JS via Playwright to hydrate dynamic schedules."),
        ("LLM-Ready Markdown: ", "Automatically strips ads, navigational headers, cookies, and footers, generating clean Markdown chunks with preserved tables."),
        ("Role in Implementation: ", "Powers Phase 3 by autonomously crawling online course bulletins, faculty websites, and active syllabus URLs into the RAG vector store.")
    ]
    for i, (b, t) in enumerate(c4ai_items):
        p = tf_c4ai.paragraphs[0] if i == 0 else tf_c4ai.add_paragraph()
        p.space_after = Pt(10)
        r1 = p.add_run()
        r1.text = "• " + b
        r1.font.bold = True
        r1.font.size = Pt(11.5)
        r1.font.color.rgb = COLOR_ACCENT_ALT
        r2 = p.add_run()
        r2.text = t
        r2.font.size = Pt(11)
        r2.font.color.rgb = COLOR_TEXT_MUTED

    s6.notes_slide.notes_text_frame.text = (
        "Presenter Notes for Slide 6:\n"
        "- Conclude by anchoring the project in peer-reviewed academic literature.\n"
        "- Explain Crawl4AI's vital role in transitioning the system from static PDFs to live web-based university portals."
    )

    output_path = os.path.join(os.getcwd(), "Ask_the_Syllabus_Bot_Presentation.pptx")
    prs.save(output_path)
    print(f"Presentation saved successfully to: {output_path}")

if __name__ == "__main__":
    create_deck()
