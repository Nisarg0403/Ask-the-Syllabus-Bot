import os
import re
import json
import time
from typing import List, Tuple, Generator, Optional
from langchain_community.vectorstores import FAISS
from langchain_core.documents import Document
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser

from app.core.config import FAISS_DIR, DEFAULT_TOP_K
from app.core.observability import log_rag_stage
from app.rag.embeddings import get_embeddings
from app.services.llm import get_llm
from app.rag.bm25 import get_bm25_index
from app.rag.rrf import reciprocal_rank_fusion
from app.rag.reranker import get_reranker
from app.rag.query_transform import rewrite_query, expand_query_intent_branches

_GENERIC_DOC_TOKENS = {
    "pdf", "file", "doc", "docs", "document", "documents",
    "syllabus", "notes", "guide", "about", "what", "the", "and", "for"
}


def resolve_target_document(
    query: str,
    available_sources: List[str],
    explicit_target: Optional[str] = None
) -> Optional[str]:
    """
    Determines if the query is scoped to a single specific PDF among available_sources.
    """
    if explicit_target and explicit_target in available_sources:
        return explicit_target

    if not query or not available_sources:
        return None

    if len(available_sources) == 1:
        return available_sources[0]

    q_lower = query.lower()

    # 1. Exact filename or normalized stem match
    exact_matches = []
    for src in available_sources:
        stem = os.path.splitext(src)[0]
        norm_stem = re.sub(r"[_\-\.]+", " ", stem).strip().lower()
        if src.lower() in q_lower or (norm_stem and norm_stem in q_lower):
            exact_matches.append(src)
    if len(exact_matches) == 1:
        return exact_matches[0]

    # 2. Distinctive token match (e.g. "vigilcart" matching "VigilCart_AI.pdf")
    token_matches = []
    for src in available_sources:
        stem = os.path.splitext(src)[0]
        tokens = [
            t.lower()
            for t in re.split(r"[^a-zA-Z0-9]+", stem)
            if len(t) >= 4 and t.lower() not in _GENERIC_DOC_TOKENS
        ]
        if any(re.search(rf"\b{re.escape(tok)}\b", q_lower) for tok in tokens):
            token_matches.append(src)

    if len(token_matches) == 1:
        return token_matches[0]

    return None


def load_vector_store() -> Optional[FAISS]:
    """Loads existing FAISS vector store index from storage."""
    embeddings = get_embeddings()
    if os.path.exists(FAISS_DIR) and len(os.listdir(FAISS_DIR)) > 0:
        return FAISS.load_local(FAISS_DIR, embeddings, allow_dangerous_deserialization=True)
    return None


def retrieve_context(
    query: str,
    db: Optional[FAISS],
    k: int = DEFAULT_TOP_K,
    use_hybrid: bool = True,
    chat_history: Optional[List[dict]] = None,
    target_document: Optional[str] = None
) -> Tuple[List[Document], bool]:
    """
    Hybrid Context Retrieval Engine with Query Transformation, Single-PDF Scoping & Stage Telemetry:
    1. Resolve optional single-PDF target from query or explicit selection.
    2. Query normalization and multi-turn reference resolution.
    3. Multi-query candidate retrieval (original + rewritten + expanded branches).
    4. Dense similarity search via FAISS (filtered to target_document if scoped).
    5. Sparse keyword search via BM25 (filtered to target_document if scoped).
    6. Merged candidate ranking via Reciprocal Rank Fusion (RRF).
    7. Cross-Encoder Re-Ranking & Evidence Score Thresholding.
    """
    if db is None:
        return [], False

    available_sources = []
    try:
        available_sources = sorted({
            d.metadata.get("source")
            for d in db.docstore._dict.values()
            if d.metadata.get("source")
        })
    except Exception:
        available_sources = []

    scoped_source = resolve_target_document(query, available_sources, target_document)

    # 1. Query Transformation Stage
    t0 = time.time()
    original_query, search_query = rewrite_query(query, chat_history=chat_history)
    t_transform = (time.time() - t0) * 1000.0
    is_rewritten = (original_query != search_query)
    log_rag_stage("QUERY_TRANSFORM", t_transform, {
        "is_rewritten": is_rewritten,
        "scoped_source": scoped_source
    })

    candidate_k = max(k * 5, 25)
    search_fetch_k = candidate_k * 3 if scoped_source else candidate_k

    # 2. Multi-Branch Candidate Retrieval (Original + Rewritten + Alias/Synonym Branches)
    raw_branches = expand_query_intent_branches(search_query) + [original_query]
    query_branches = []
    for q_cand in raw_branches:
        if q_cand and q_cand.strip() and q_cand not in query_branches:
            query_branches.append(q_cand)

    dense_candidates_dict = {}
    sparse_candidates_dict = {}

    t0_dense = time.time()
    for q_branch in query_branches:
        try:
            dense_results = db.similarity_search_with_score(q_branch, k=search_fetch_k)
            for doc, score in dense_results:
                if scoped_source and doc.metadata.get("source") != scoped_source:
                    continue
                cid = doc.metadata.get("chunk_id") or doc.page_content[:60]
                sim_score = 1.0 / (1.0 + score)
                if cid not in dense_candidates_dict or sim_score > dense_candidates_dict[cid][1]:
                    dense_candidates_dict[cid] = (doc, sim_score)
        except Exception as e:
            log_rag_stage("DENSE_SEARCH", (time.time() - t0_dense) * 1000.0, error=str(e))

    dense_docs = list(dense_candidates_dict.values())
    log_rag_stage("DENSE_SEARCH", (time.time() - t0_dense) * 1000.0, {"candidate_count": len(dense_docs)})

    # 3. Sparse BM25 Retrieval Stage
    t0_sparse = time.time()
    bm25_index = get_bm25_index()
    if bm25_index:
        for q_branch in query_branches:
            bm25_res = bm25_index.search(q_branch, top_k=search_fetch_k)
            for doc, score in bm25_res:
                if scoped_source and doc.metadata.get("source") != scoped_source:
                    continue
                cid = doc.metadata.get("chunk_id") or doc.page_content[:60]
                if cid not in sparse_candidates_dict or score > sparse_candidates_dict[cid][1]:
                    sparse_candidates_dict[cid] = (doc, score)

    bm25_docs = list(sparse_candidates_dict.values())
    log_rag_stage("SPARSE_SEARCH", (time.time() - t0_sparse) * 1000.0, {"candidate_count": len(bm25_docs)})

    if not dense_docs and not bm25_docs:
        return [], False

    # 4. Reciprocal Rank Fusion Stage
    t0 = time.time()
    if use_hybrid and bm25_docs and dense_docs:
        fused_candidates = reciprocal_rank_fusion(dense_docs, bm25_docs, k=60, top_n=candidate_k)
    else:
        fused_candidates = dense_docs if dense_docs else bm25_docs
    log_rag_stage("RRF_FUSION", (time.time() - t0) * 1000.0, {"fused_count": len(fused_candidates)})

    # 5. Cross-Encoder Re-Ranking & Evidence Thresholding (Abstention Gate) Stage
    t0 = time.time()
    reranker = get_reranker()

    best_reranked_tuples = []
    best_has_sufficient = False
    max_branch_score = -1.0

    for q_branch in query_branches:
        r_tuples, has_suff = reranker.rerank(q_branch, fused_candidates, top_n=k)
        branch_max = r_tuples[0][1] if r_tuples else 0.0
        if branch_max > max_branch_score:
            max_branch_score = branch_max
            best_reranked_tuples = r_tuples
            best_has_sufficient = has_suff

    reranked_tuples = best_reranked_tuples
    has_sufficient_evidence = best_has_sufficient

    # If a specific document is scoped (or overview query) and we retrieved chunks from it, allow answering
    if not has_sufficient_evidence and reranked_tuples:
        q_low = query.lower()
        is_overview = any(w in q_low for w in ("about", "summary", "summarize", "overview", "explain", "describe"))
        if scoped_source or is_overview:
            has_sufficient_evidence = True

    t_rerank = (time.time() - t0) * 1000.0

    log_rag_stage("RERANKING", t_rerank, {
        "candidate_count_before": len(fused_candidates),
        "candidate_count_after": len(reranked_tuples),
        "top_score": round(max_branch_score, 4),
        "has_sufficient_evidence": has_sufficient_evidence
    })

    final_docs = [doc for doc, _score in reranked_tuples]
    return final_docs, has_sufficient_evidence


def stream_answer(
    query: str,
    retrieved_docs: List[Document],
    llm_provider: str,
    model_name: str,
    api_key: Optional[str] = None,
    temperature: float = 0.2,
    has_sufficient_evidence: bool = True,
    base_url: Optional[str] = None,
    chat_history: Optional[List[dict]] = None
) -> Generator[str, None, None]:
    """
    Constructs grounded prompt context (with optional multi-turn chat history) and yields token chunks from LLM.
    If evidence is insufficient (abstention gate), yields a polite abstention response.
    """
    if not has_sufficient_evidence or not retrieved_docs:
        yield "I couldn't find sufficient evidence in the uploaded documents to answer this question."
        return

    context_str = ""
    for doc in retrieved_docs:
        source = doc.metadata.get("source", "Unknown Source")
        page = doc.metadata.get("page", "N/A")
        context_str += f"[Source: {source}, Page: {page}]\n{doc.page_content}\n\n"

    history_str = ""
    if chat_history:
        recent = chat_history[-6:]
        lines = []
        for turn in recent:
            role = "User" if turn.get("sender") == "user" else "Assistant"
            txt = (turn.get("text") or "").strip()
            if txt:
                lines.append(f"{role}: {txt[:500]}")
        if lines:
            history_str = "\nRecent Conversation:\n" + "\n".join(lines) + "\n"

    prompt = ChatPromptTemplate.from_messages([
        ("system", """You are an academic & document assistant called 'Ask-the-Syllabus Bot'.
Your task is to answer the user's question concisely and accurately, strictly grounded in the provided context.
If the context does not contain the information needed to answer the question, state clearly: "I cannot find the answer to this question in the provided documents."

Answering & Formatting Rules:
1. Answer ONLY what the user asked. Do NOT dump the entire document or unrelated sections.
   - If the user asks what a document is about, provide a brief 2-3 sentence overview followed by 3-5 concise bullet points of its core purpose/topics.
   - If the user asks a specific question, answer that question directly and clearly.
2. Use clean, standard Markdown:
   - Use `### Heading` on its own line with a blank line before and after.
   - Use `- ` bullet points or `1. ` numbered items, each on its own line.
   - Bold key terms (`**Term:**`).
   - Do NOT use `---` horizontal rules or pipe `|` characters unless inside a proper Markdown table or fenced code block.
{history}
Context:
{context}"""),
        ("human", "{question}")
    ])

    t0 = time.time()
    llm = get_llm(llm_provider, model_name, api_key, temperature, base_url=base_url)
    chain = prompt | llm | StrOutputParser()

    token_count = 0
    for chunk in chain.stream({"context": context_str, "question": query, "history": history_str}):
        if chunk:
            token_count += 1
            yield chunk

    t_gen = (time.time() - t0) * 1000.0
    log_rag_stage("GENERATION", t_gen, {
        "provider": llm_provider,
        "model": model_name,
        "tokens_yielded": token_count
    })


def generate_followup_questions(
    query: str,
    retrieved_docs: List[Document],
    llm_provider: str,
    model_name: str,
    api_key: Optional[str] = None,
    base_url: Optional[str] = None
) -> List[str]:
    """
    Generates 2-3 short, clickable follow-up questions strictly grounded in the retrieved PDF chunks
    and the user's current query.
    """
    if not retrieved_docs:
        return []

    context_excerpt = "\n\n".join(
        f"[{d.metadata.get('source', 'Doc')}, p.{d.metadata.get('page', '?')}] {d.page_content[:600]}"
        for d in retrieved_docs[:4]
    )

    prompt = ChatPromptTemplate.from_messages([
        ("system", """Based strictly on the document excerpts below and the user's question, suggest 3 short, specific follow-up questions the user might ask next about this same document.
Rules:
- Return ONLY a valid JSON array of 2 to 3 strings, e.g. ["Question 1?", "Question 2?", "Question 3?"].
- Each question must be answerable from the document excerpts and under 14 words.
- Do not include any markdown, numbering, or explanation outside the JSON array.

Document Excerpts:
{context}"""),
        ("human", "User's question: {question}")
    ])

    try:
        llm = get_llm(llm_provider, model_name, api_key, temperature=0.3, base_url=base_url)
        chain = prompt | llm | StrOutputParser()
        raw = chain.invoke({"context": context_excerpt, "question": query}).strip()

        # Extract JSON array if wrapped in markdown or thinking tags
        match = re.search(r"\[[\s\S]*\]", raw)
        if match:
            parsed = json.loads(match.group(0))
            if isinstance(parsed, list):
                cleaned = [str(q).strip() for q in parsed if isinstance(q, str) and q.strip()]
                return cleaned[:3]
    except Exception:
        pass

    return []
