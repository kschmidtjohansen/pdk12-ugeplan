"""Indstillinger fra miljøvariabler. Hemmeligheder står aldrig i koden."""
from __future__ import annotations

import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    # Delt nøgle med PolyPlans edge functions (Supabase secret GPU_WORKER_TOKEN).
    worker_token: str
    # Svaret til p360-capture sendes med denne hemmelighed (Supabase secret CAPTURE_CALLBACK_SECRET).
    callback_secret: str
    # Kun svar til disse adresser (PolyPlans Supabase-projekt), så et job ikke kan sende data andre steder hen.
    allowed_callback_prefix: str
    # Kun hent optagelser fra denne adresse (Supabase Storage).
    allowed_download_prefix: str
    egoblur_face: str | None
    egoblur_lp: str | None
    work_dir: str
    max_frames: int
    speech_model: str
    embed_model: str
    # Geometri for iPhone-video: "mapanything" (standard) eller "da3" (DA3-BASE + DA3METRIC-LARGE).
    video_geometry: str


def load() -> Settings:
    supabase = os.environ.get("SUPABASE_URL", "").rstrip("/")
    return Settings(
        worker_token=os.environ.get("WORKER_TOKEN", ""),
        callback_secret=os.environ.get("CAPTURE_CALLBACK_SECRET", ""),
        allowed_callback_prefix=f"{supabase}/functions/v1/" if supabase else "",
        allowed_download_prefix=f"{supabase}/storage/v1/" if supabase else "",
        egoblur_face=os.environ.get("EGOBLUR_FACE_MODEL") or None,
        egoblur_lp=os.environ.get("EGOBLUR_LP_MODEL") or None,
        work_dir=os.environ.get("WORK_DIR", "/tmp/polyplan-jobs"),
        max_frames=int(os.environ.get("MAX_FRAMES", "160")),
        speech_model=os.environ.get("SPEECH_MODEL", "CoRal-project/roest-v3-whisper-1.5b"),
        embed_model=os.environ.get("EMBED_MODEL", "intfloat/multilingual-e5-small"),
        video_geometry="da3" if os.environ.get("VIDEO_GEOMETRY", "").strip().lower() == "da3" else "mapanything",
    )
