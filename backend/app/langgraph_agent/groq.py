import os
import json
import re
from typing import Any, Dict

import httpx


class GroqError(Exception):
    """Raised when Groq API calls fail (network or upstream errors)."""


class GroqClient:
    """Light wrapper around a Groq LLM HTTP endpoint (OpenAI-compatible).

    Configure with environment variables:
    - GROQ_API_URL (e.g. https://api.groq.com/openai/v1)
    - GROQ_API_KEY
    - GROQ_MODEL_NAME (e.g. gemma2-9b-it)
    """

    def __init__(self):
        # Official Groq Cloud endpoint is OpenAI-compatible
        self.api_url = os.getenv("GROQ_API_URL", "https://api.groq.com/openai/v1")
        self.api_key = os.getenv("GROQ_API_KEY")
        self.mock = os.getenv("MOCK_GROQ", "false").lower() in ("1", "true", "yes")
        self.model = os.getenv("GROQ_MODEL_NAME", "llama-3.3-70b-versatile")
        self._client = httpx.AsyncClient(timeout=30.0)

    async def infer(self, prompt: str, temperature: float = 0.0) -> Dict[str, Any]:
        """
        Sends a request to Groq API.
        'prompt' can be a raw string or a JSON string with 'system' and 'user' keys.
        """
        # Return a deterministic mock response when MOCK_GROQ is enabled
        if self.mock:
            try:
                j = json.loads(prompt)
                user_text = j.get("user") or j.get("input") or str(j)
            except Exception:
                user_text = prompt

            return {
                "doctor_name": "Dr. Demo",
                "notes": user_text,
                "products": [{"name": "Demo Product", "code": "DP-001", "quantity": 1}],
                "follow_ups": [{"action": "Schedule follow-up", "due_in_days": 7, "notes": "Auto-generated mock"}],
                "sentiment": "neutral",
            }

        if not self.api_key:
            raise GroqError("GROQ_API_KEY is not set in environment variables.")

        # Parse structured prompt if provided as JSON
        messages = []
        is_json_requested = False
        try:
            j = json.loads(prompt)
            if isinstance(j, dict) and ("system" in j or "user" in j):
                if "system" in j:
                    messages.append({"role": "system", "content": j["system"]})
                    if "JSON" in j["system"]:
                        is_json_requested = True
                if "user" in j:
                    messages.append({"role": "user", "content": j["user"]})
            else:
                messages.append({"role": "user", "content": str(prompt)})
        except Exception:
            messages.append({"role": "user", "content": str(prompt)})

        # Prepare OpenAI-compatible payload
        url = f"{self.api_url.rstrip('/')}/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        payload = {
            "model": self.model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": 1024,
        }
        
        # Only certain models support json_object mode, but it's safer to try if requested
        if is_json_requested:
            payload["response_format"] = {"type": "json_object"}

        try:
            resp = await self._client.post(url, headers=headers, json=payload)
            resp.raise_for_status()
        except httpx.HTTPStatusError as e:
            msg = e.response.text
            try:
                error_data = e.response.json()
                if "error" in error_data:
                    msg = error_data["error"].get("message", msg)
            except Exception:
                pass
            raise GroqError(f"Groq API Error ({e.response.status_code}): {msg}") from e
        except httpx.RequestError as e:
            raise GroqError(f"Request error communicating with Groq API: {e}") from e

        data = resp.json()
        
        # Parse OpenAI-compatible response
        try:
            content = data["choices"][0]["message"]["content"].strip()
            
            # Try to extract JSON from the content (handling potential markdown blocks)
            json_match = re.search(r"(\{.*\})", content, re.DOTALL)
            if json_match:
                try:
                    return json.loads(json_match.group(1))
                except Exception:
                    pass
            
            # Fallback to direct parse or raw text
            try:
                return json.loads(content)
            except Exception:
                return {"text": content}
                
        except (KeyError, IndexError) as e:
            raise GroqError(f"Unexpected response format from Groq: {json.dumps(data)}") from e
