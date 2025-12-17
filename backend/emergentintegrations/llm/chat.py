# emergentintegrations/llm/chat.py
import os
from typing import List, Optional, Any
import openai

class ImageContent:
    def __init__(self, image_base64: str):
        self.image_base64 = image_base64

class UserMessage:
    def __init__(self, text: str, file_contents: Optional[List[Any]] = None):
        self.text = text
        self.file_contents = file_contents or []

class LlmChat:
    def __init__(self, api_key: Optional[str] = None, session_id: Optional[str] = None, system_message: str = ""):
        # prefer provided key, else env vars OPENAI_API_KEY or EMERGENT_LLM_KEY
        key = api_key or os.getenv("OPENAI_API_KEY") or os.getenv("EMERGENT_LLM_KEY")
        if key:
            openai.api_key = key
        self.session_id = session_id
        self.system_message = system_message
        self.provider = None
        self.model_name = None

    def with_model(self, provider: str, model_name: str):
        # simple provider/model tracking; currently we only implement OpenAI
        self.provider = provider
        self.model_name = model_name
        return self

    async def send_message(self, user_message: UserMessage) -> str:
        messages = []
        if self.system_message:
            messages.append({"role": "system", "content": self.system_message})
        messages.append({"role": "user", "content": user_message.text})

        # If image provided, append a short marker (we avoid embedding full base64 to keep payload sane)
        for f in user_message.file_contents:
            if isinstance(f, ImageContent):
                preview = f.image_base64[:200] + ("..." if len(f.image_base64) > 200 else "")
                messages.append({"role": "user", "content": f"[IMAGE (base64 preview)]: {preview}"})

        model = self.model_name or "gpt-3.5-turbo"
        try:
            # async OpenAI call (requires openai package supporting .acreate)
            resp = await openai.ChatCompletion.acreate(model=model, messages=messages, max_tokens=800)
            return resp.choices[0].message.content
        except AttributeError:
            # fallback if async not available in this openai version
            resp = openai.ChatCompletion.create(model=model, messages=messages, max_tokens=800)
            return resp.choices[0].message.content
        except Exception as e:
            # bubble up simple string for server logs; server already handles exceptions
            raise