from typing import Optional, Dict, Any, List
import requests
from app.core.config import OLLAMA_BASE_URL, OPENROUTER_BASE_URL

HUGGINGFACE_ROUTER_URL = "https://router.huggingface.co/v1"


def get_llm(
    llm_provider: str,
    model_name: str,
    api_key: Optional[str] = None,
    temperature: float = 0.2,
    base_url: Optional[str] = None,
):
    """
    Factory to return the selected LLM wrapper (Ollama, OpenRouter, HuggingFace, or OpenAI-compatible).
    """
    provider_clean = (llm_provider or "").strip().lower()
    clean_base = (base_url or "").strip().rstrip("/") or None
    clean_key = (api_key or "").strip() or None

    if provider_clean == "ollama":
        from langchain_ollama import ChatOllama
        kwargs: Dict[str, Any] = {
            "model": model_name,
            "temperature": temperature,
            "base_url": clean_base or OLLAMA_BASE_URL,
        }
        if clean_key:
            kwargs["client_kwargs"] = {
                "headers": {"Authorization": f"Bearer {clean_key}"}
            }
        return ChatOllama(**kwargs)

    elif provider_clean == "openrouter":
        from langchain_openai import ChatOpenAI
        if not clean_key:
            raise ValueError("OpenRouter API key is required.")
        return ChatOpenAI(
            model=model_name,
            openai_api_key=clean_key,
            openai_api_base=clean_base or OPENROUTER_BASE_URL,
            temperature=temperature,
            default_headers={
                "HTTP-Referer": "https://github.com/google-deepmind/antigravity",
                "X-Title": "Ask-the-Syllabus Bot",
            },
        )

    elif provider_clean in ("huggingface", "hf"):
        from langchain_openai import ChatOpenAI
        if not clean_key:
            raise ValueError("Hugging Face API token is required.")
        return ChatOpenAI(
            model=model_name,
            openai_api_key=clean_key,
            openai_api_base=clean_base or HUGGINGFACE_ROUTER_URL,
            temperature=temperature,
        )

    elif provider_clean in ("openai_compatible", "openai", "custom"):
        from langchain_openai import ChatOpenAI
        if not clean_base:
            raise ValueError("Base URL is required for OpenAI-compatible providers.")
        return ChatOpenAI(
            model=model_name,
            openai_api_key=clean_key or "not-needed",
            openai_api_base=clean_base,
            temperature=temperature,
        )

    else:
        raise ValueError(f"Unknown LLM provider: {llm_provider}")


def fetch_provider_models(
    provider: str,
    api_key: Optional[str] = None,
    base_url: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Dynamically fetch available models from the chosen provider API using the user's key/URL.
    """
    provider_clean = (provider or "").strip().lower()
    clean_base = (base_url or "").strip().rstrip("/") or None
    clean_key = (api_key or "").strip() or None

    if provider_clean == "ollama":
        target = clean_base or OLLAMA_BASE_URL
        headers = {"Authorization": f"Bearer {clean_key}"} if clean_key else {}
        resp = requests.get(f"{target}/api/tags", headers=headers, timeout=8)
        resp.raise_for_status()
        models_data = resp.json().get("models", [])
        return {
            "online": True,
            "provider": "ollama",
            "models": [m["name"] for m in models_data if m.get("name")],
        }

    elif provider_clean == "openrouter":
        if not clean_key:
            raise ValueError("OpenRouter API key is required to fetch models.")
        # Validate key first
        auth_resp = requests.get(
            f"{clean_base or OPENROUTER_BASE_URL}/auth/key",
            headers={"Authorization": f"Bearer {clean_key}"},
            timeout=8,
        )
        if auth_resp.status_code in (401, 403):
            raise ValueError("Invalid OpenRouter API key.")

        resp = requests.get(
            f"{clean_base or OPENROUTER_BASE_URL}/models",
            headers={"Authorization": f"Bearer {clean_key}"},
            timeout=10,
        )
        resp.raise_for_status()
        raw_models = resp.json().get("data", [])
        # Put free models first, then sort alphabetically
        model_ids: List[str] = [m["id"] for m in raw_models if m.get("id")]
        model_ids.sort(key=lambda mid: (0 if ":free" in mid else 1, mid))
        return {
            "online": True,
            "provider": "openrouter",
            "models": model_ids,
        }

    elif provider_clean in ("huggingface", "hf"):
        if not clean_key:
            raise ValueError("Hugging Face API token is required to fetch models.")
        whoami = requests.get(
            "https://huggingface.co/api/whoami-v2",
            headers={"Authorization": f"Bearer {clean_key}"},
            timeout=8,
        )
        if whoami.status_code in (401, 403):
            raise ValueError("Invalid Hugging Face API token.")

        resp = requests.get(
            f"{clean_base or HUGGINGFACE_ROUTER_URL}/models",
            headers={"Authorization": f"Bearer {clean_key}"},
            timeout=10,
        )
        resp.raise_for_status()
        raw_models = resp.json().get("data", [])
        model_ids = sorted([m["id"] for m in raw_models if m.get("id")])
        return {
            "online": True,
            "provider": "huggingface",
            "models": model_ids,
        }

    elif provider_clean in ("openai_compatible", "openai", "custom"):
        if not clean_base:
            raise ValueError("Base URL is required for OpenAI-compatible providers.")
        headers = {"Authorization": f"Bearer {clean_key}"} if clean_key else {}
        resp = requests.get(f"{clean_base}/models", headers=headers, timeout=10)
        resp.raise_for_status()
        raw_models = resp.json().get("data", [])
        model_ids = sorted([m["id"] for m in raw_models if m.get("id")])
        return {
            "online": True,
            "provider": "openai_compatible",
            "models": model_ids,
        }

    else:
        raise ValueError(f"Unsupported provider: {provider}")
