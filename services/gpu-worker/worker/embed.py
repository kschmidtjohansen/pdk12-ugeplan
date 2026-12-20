"""
Tekst til vektorer til søgning på betydning: intfloat/multilingual-e5-small (MIT, 384 tal).

E5 kræver præfikserne "query: " (det, man søger efter) og "passage: " (det, der søges i).
"""
from __future__ import annotations

DIM = 384
MAX_TEXTS = 64
MAX_CHARS = 2000


def prefixed(texts: list[str], kind: str) -> list[str]:
    if kind not in ("query", "passage"):
        raise ValueError("kind skal være 'query' eller 'passage'")
    return [f"{kind}: {' '.join((t or '').split())[:MAX_CHARS]}" for t in texts]


class Embedder:
    def __init__(self, model_id: str, device: str = "cuda"):
        import torch
        from transformers import AutoModel, AutoTokenizer

        self.torch = torch
        self.device = device
        self.tok = AutoTokenizer.from_pretrained(model_id)
        self.model = AutoModel.from_pretrained(model_id).to(device).eval()

    def __call__(self, texts: list[str], kind: str) -> list[list[float]]:
        torch = self.torch
        if not texts or len(texts) > MAX_TEXTS:
            raise ValueError(f"Mellem 1 og {MAX_TEXTS} tekster ad gangen.")
        batch = self.tok(prefixed(texts, kind), max_length=512, padding=True, truncation=True, return_tensors="pt").to(self.device)
        with torch.no_grad():
            hidden = self.model(**batch).last_hidden_state
        mask = batch["attention_mask"][..., None].bool()
        mean = hidden.masked_fill(~mask, 0.0).sum(dim=1) / mask.sum(dim=1)
        vecs = torch.nn.functional.normalize(mean, p=2, dim=1)
        return [[round(float(x), 6) for x in v] for v in vecs.cpu()]
