"""
Dansk tale til tekst med Røst (CoRal-projektet, Alexandra Instituttet).

Licensen er en tilpasset OpenRAIL, der tillader erhvervsbrug, men ikke stemmesyntese eller
biometrisk identifikation. Vi bruger den kun til at skrive noter; lyden gemmes ikke.
"""
from __future__ import annotations

import tempfile

MAX_AUDIO_BYTES = 25 * 1024 * 1024
MAX_SECONDS = 300
SUFFIX = {"audio/webm": ".webm", "audio/ogg": ".ogg", "audio/mp4": ".m4a", "audio/mpeg": ".mp3", "audio/wav": ".wav", "audio/x-wav": ".wav"}


def suffix_for(content_type: str) -> str:
    return SUFFIX.get((content_type or "").split(";")[0].strip().lower(), ".webm")


def tidy(text: str) -> str:
    """Stort begyndelsesbogstav og punktum til sidst, så noten kan bruges, som den er."""
    t = " ".join((text or "").split())
    if not t:
        return ""
    t = t[0].upper() + t[1:]
    return t if t[-1] in ".!?" else t + "."


class Transcriber:
    def __init__(self, model_id: str, device: str = "cuda"):
        import torch
        from transformers import pipeline

        self.pipe = pipeline(
            "automatic-speech-recognition",
            model=model_id,
            device=0 if device == "cuda" else -1,
            torch_dtype=torch.float16 if device == "cuda" else torch.float32,
        )

    def __call__(self, audio: bytes, content_type: str) -> str:
        if len(audio) > MAX_AUDIO_BYTES:
            raise ValueError("Optagelsen er for lang.")
        # ffmpeg (i Docker-billedet) læser webm/mp4 fra telefonerne; filen slettes, når blokken slutter
        kwargs = {"chunk_length_s": 30}
        if getattr(self.pipe.model.config, "model_type", "") == "whisper":
            kwargs["generate_kwargs"] = {"language": "danish", "task": "transcribe"}
        with tempfile.NamedTemporaryFile(suffix=suffix_for(content_type)) as f:
            f.write(audio)
            f.flush()
            out = self.pipe(f.name, **kwargs)
        return tidy(out["text"] if isinstance(out, dict) else str(out))
