import re
from typing import List, Dict, Tuple, Optional

PRONOUN_REFERENCE_PATTERNS = [
    re.compile(r'\b(it|its|this|that|these|those|they|them|the topic|this topic|that topic|this section|that section|the previous point|the previous topic)\b', re.IGNORECASE)
]

TECHNICAL_IDENTIFIER_PATTERN = re.compile(
    r'\b((?:topic|project|problem\s+statement|problem|ps|unit|chapter|lab|assignment)\s*[-:]?\s*\d+|cs\d+)\b',
    re.IGNORECASE
)

IDENTIFIER_NUMERIC_PATTERN = re.compile(
    r'\b(topic|project|problem\s+statement|problem|ps|unit|chapter)\s*[-:]?\s*(\d+)\b',
    re.IGNORECASE
)

def normalize_query(query: str) -> str:
    """
    Safely normalizes raw query text:
    - Strips leading/trailing whitespace
    - Collapses internal whitespace
    - Preserves letters, numbers, casing, technical terms, and punctuation
    """
    if not query:
        return ""
    cleaned = query.strip()
    cleaned = re.sub(r'\s+', ' ', cleaned)
    return cleaned

def expand_technical_identifier_aliases(query: str) -> str:
    """
    Expands numerical identifiers (e.g. 'project 157' or 'ps 157') to include common document aliases
    such as Topic 157, Problem Statement 157, and PS 157 for robust retrieval matching.
    """
    matches = IDENTIFIER_NUMERIC_PATTERN.findall(query)
    if not matches:
        return query

    aliases = []
    for term_type, num in matches:
        aliases.extend([
            f"Topic {num}",
            f"Project {num}",
            f"Problem Statement {num}",
            f"PS {num}"
        ])

    # Append unique aliases not already in the query
    new_aliases = [alias for alias in aliases if alias.lower() not in query.lower()]
    if new_aliases:
        return f"{query} {' '.join(new_aliases)}"
    return query

def is_follow_up_query(query: str) -> bool:
    """
    Determines if query contains reference pronouns or is dependent on conversational history.
    """
    normalized = normalize_query(query)
    for pattern in PRONOUN_REFERENCE_PATTERNS:
        if pattern.search(normalized):
            return True
    return False

def extract_topic_or_subject(history: List[Dict[str, str]]) -> Optional[str]:
    """
    Extracts key topic, subject, or technical identifier from recent dialogue turns (max 4 turns).
    """
    for turn in reversed(history[-4:]):
        content = turn.get("content", "") or turn.get("message", "") or turn.get("text", "")
        if not content:
            continue
        
        # Check for explicit technical identifiers (e.g. Topic 162, Project 157)
        match = TECHNICAL_IDENTIFIER_PATTERN.search(content)
        if match:
            return match.group(0).strip()
            
        # Check for bold or subject phrases
        bold_match = re.search(r'\*\*([^*]+)\*\*', content)
        if bold_match and len(bold_match.group(1).strip()) < 40:
            return bold_match.group(1).strip()
            
        # Look for "discussing X" or "about X"
        disc_match = re.search(r'\b(?:discussing|about|regarding)\s+([A-Za-z0-9\s]{3,30})\b', content, re.IGNORECASE)
        if disc_match:
            return disc_match.group(1).strip()

    return None

DOMAIN_SYNONYM_MAP = [
    (re.compile(r'\b(late|delay|delayed|delays|overdue|after deadline|missed deadline)\b', re.I), "late assignment submission policy time constraint marks reduction penalty"),
    (re.compile(r'\b(grading|marks|weightage|points|evaluation|scores|scaled)\b', re.I), "jury assignment marks continuous assessment percentage breakdown"),
    (re.compile(r'\b(jury|presentation|juries)\b', re.I), "jury examination assessment evaluation"),
    (re.compile(r'\b(policy|rule|rules|guideline|guidelines|requirement|requirements|continuity)\b', re.I), "rules regulations policy guidelines continuity"),
    (re.compile(r'\b(ese|end sem|end semester)\b', re.I), "ESE Jury End-Semester evaluation"),
]

def expand_query_synonyms(query: str) -> str:
    """
    Expands academic & syllabus query terms with relevant domain synonyms
    to increase retrieval recall across varied query phrasings.
    """
    added_terms = []
    for pattern, expansion in DOMAIN_SYNONYM_MAP:
        if pattern.search(query):
            for term in expansion.split():
                if term.lower() not in query.lower() and term.lower() not in [t.lower() for t in added_terms]:
                    added_terms.append(term)
    if added_terms:
        return f"{query} {' '.join(added_terms)}"
    return query

def expand_query_intent_branches(query: str) -> List[str]:
    """
    Returns separate query expansion branches for numerical aliases and domain synonyms
    so retrieval and reranking can independently evaluate exact ID queries and domain synonym queries.
    """
    branches = [query]
    
    # Branch 1: Numerical identifier expansion (Topic 157 / Project 157 / PS 157)
    id_expanded = expand_technical_identifier_aliases(query)
    if id_expanded != query:
        branches.append(id_expanded)

    # Branch 2: Domain synonym expansion
    syn_expanded = expand_query_synonyms(query)
    if syn_expanded != query:
        branches.append(syn_expanded)
        
    # Branch 3: Combined expansion
    combined = expand_query_synonyms(id_expanded)
    if combined not in branches:
        branches.append(combined)

    return branches

def rewrite_query(
    query: str,
    chat_history: Optional[List[Dict[str, str]]] = None,
    llm=None
) -> Tuple[str, str]:
    """
    Query Transformation Engine:
    Resolves conversational pronouns and normalizes whitespace.
    
    Returns:
        - original_query: Exact query string supplied by user
        - rewritten_query: Cleaned & contextualized query
    """
    original_query = query
    normalized = normalize_query(query)

    if not chat_history or not is_follow_up_query(normalized):
        return original_query, normalized

    topic_context = extract_topic_or_subject(chat_history)
    if not topic_context:
        return original_query, normalized

    rewritten = normalized
    rewritten = re.sub(r'\b(its|it\'s)\b', f"{topic_context}'s", rewritten, flags=re.IGNORECASE)
    rewritten = re.sub(r'\b(it|this|that|the topic|this topic|that topic|this section|that section)\b', topic_context, rewritten, flags=re.IGNORECASE)
    rewritten = normalize_query(rewritten)

    if not rewritten or len(rewritten) < len(normalized):
        return original_query, normalized

    return original_query, rewritten
