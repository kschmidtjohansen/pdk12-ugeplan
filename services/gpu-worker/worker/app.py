"""
HTTP-API for PolyPlans GPU-server. Kun PolyPlans edge functions kalder den (fælles nøgle WORKER_TOKEN).

  GET  /health       - kører serveren, og hvilke modeller er klar (ingen hemmeligheder)
  POST /jobs         - optagelse fra p360-capture; svaret sendes senere til callback
  POST /transcribe   - lyd → dansk tekst (Røst); lyden gemmes ikke
  POST /embed        - tekster → vektorer (multilingual-e5-small)
"""
from __future__ import annotations

import hmac
import logging
import os
import queue
import re
import threading
import time
from typing import Any

import requests
from fastapi import Depends, FastAPI, File, Header, HTTPException, UploadFile
from pydantic import BaseModel, Field

from . import config
from .capture import Tools, run_capture
from .embed import MAX_TEXTS
from .speech import MAX_AUDIO_BYTES

log = logging.getLogger("gpu-worker")
settings = config.load()
from contextlib import asynccontextmanager


@asynccontextmanager
async def _lifespan(_app):
    if os.environ.get("START_JOB_LOOP", "1") == "1":
        start_job_loop()
    yield


app = FastAPI(title="PolyPlan GPU-server", docs_url=None, redoc_url=None, openapi_url=None, lifespan=_lifespan)
UUID = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", re.I)

jobs: "queue.Queue[dict]" = queue.Queue(maxsize=50)
_models: dict[str, Any] = {}
_lock = threading.Lock()


def model(name: str):
    """Indlæser en model første gang, den skal bruges (tungt), og genbruger den."""
    with _lock:
        if name not in _models:
            if name == "blur":
                from .blur import Blurrer
                _models[name] = Blurrer(settings.egoblur_face, settings.egoblur_lp)
            elif name == "recon":
                from .geometry import Reconstructor
                _models[name] = Reconstructor()
            elif name == "da3":
                from .da3 import DA3Reconstructor
                _models[name] = DA3Reconstructor()
            elif name == "speech":
                from .speech import Transcriber
                _models[name] = Transcriber(settings.speech_model)
            elif name == "embed":
                from .embed import Embedder
                _models[name] = Embedder(settings.embed_model)
        return _models[name]


def require_token(authorization: str = Header(default="")) -> None:
    if not settings.worker_token:
        raise HTTPException(503, "Serveren mangler WORKER_TOKEN")
    given = authorization[7:].strip() if authorization.startswith("Bearer ") else ""
    if not hmac.compare_digest(given.encode(), settings.worker_token.encode()):
        raise HTTPException(401, "unauthorized")


class FileRef(BaseModel):
    path: str
    url: str


class Upload(BaseModel):
    path: str
    url: str


class Job(BaseModel):
    id: str
    mode: str = Field(pattern="^(ar|video)$")
    purpose: str = Field(pattern="^(both|plan|model)$")
    steps: list[str] = []
    files: list[FileRef]
    callback: str
    uploads: dict[str, Upload] = {}


@app.get("/health")
def health() -> dict:
    try:
        import torch
        gpu = bool(torch.cuda.is_available())
    except Exception:  # noqa: BLE001
        gpu = False
    return {"ok": True, "gpu": gpu, "faceBlur": bool(settings.egoblur_face), "videoGeometry": settings.video_geometry, "queue": jobs.qsize()}


@app.post("/jobs", status_code=202, dependencies=[Depends(require_token)])
def submit(job: Job) -> dict:
    if not UUID.match(job.id):
        raise HTTPException(400, "bad_id")
    if not settings.allowed_callback_prefix or not job.callback.startswith(settings.allowed_callback_prefix):
        raise HTTPException(400, "callback_not_allowed")
    if "blur" not in job.steps or job.steps[0] != "blur":
        # sløring skal altid være første trin
        raise HTTPException(400, "blur_must_be_first")
    if not settings.egoblur_face:
        # uden ansigtssløring tager serveren ikke imod optagelser (de bliver liggende og sendes igen af sweep)
        raise HTTPException(503, "face_blur_missing")
    try:
        jobs.put_nowait(job.model_dump())
    except queue.Full:
        raise HTTPException(503, "busy") from None
    return {"jobId": job.id}


@app.post("/transcribe", dependencies=[Depends(require_token)])
def transcribe(audio: UploadFile = File(...)) -> dict:
    data = audio.file.read(MAX_AUDIO_BYTES + 1)
    if len(data) > MAX_AUDIO_BYTES:
        raise HTTPException(413, "too_large")
    try:
        return {"text": model("speech")(data, audio.content_type or "")}
    except ValueError as e:
        raise HTTPException(400, str(e)) from None


class EmbedIn(BaseModel):
    texts: list[str] = Field(min_length=1, max_length=MAX_TEXTS)
    kind: str = Field(pattern="^(query|passage)$")


@app.post("/embed", dependencies=[Depends(require_token)])
def embed(body: EmbedIn) -> dict:
    return {"dim": 384, "vectors": model("embed")(body.texts, body.kind)}


# ---------- job-løkke (én ad gangen: GPU'ens hukommelse) ----------

def _get(url: str) -> bytes:
    r = requests.get(url, timeout=120)
    r.raise_for_status()
    return r.content


def _put(url: str, body: bytes, content_type: str) -> None:
    if settings.allowed_download_prefix and not url.startswith(settings.allowed_download_prefix):
        raise ValueError("Modellen må kun gemmes i PolyPlans lager.")
    r = requests.put(url, data=body, headers={"content-type": content_type, "x-upsert": "true"}, timeout=300)
    r.raise_for_status()


def _reply(callback: str, body: dict) -> None:
    for attempt in range(4):
        try:
            r = requests.post(callback, json={"action": "result", **body},
                              headers={"x-capture-secret": settings.callback_secret}, timeout=60)
            if r.status_code < 500:
                return
        except requests.RequestException:
            pass
        time.sleep(5 * (attempt + 1))
    log.error("Kunne ikke sende svar for %s", body.get("id"))


def _loop() -> None:
    while True:
        job = jobs.get()
        try:
            tools = Tools(
                blur=model("blur"), recon=model("recon"), get=_get, put=_put,
                video_recon=model("da3") if settings.video_geometry == "da3" else None,
                allowed_download_prefix=settings.allowed_download_prefix,
                work_dir=settings.work_dir, max_frames=settings.max_frames,
            )
            result = run_capture(job, tools)
        except Exception:  # noqa: BLE001 - modellerne kunne ikke indlæses; svar alligevel
            log.exception("Job %s fejlede før behandling", job.get("id"))
            result = {"ok": False, "id": job.get("id"), "error": "Serveren kunne ikke starte behandlingen."}
        _reply(job["callback"], result)
        jobs.task_done()


def start_job_loop() -> None:
    threading.Thread(target=_loop, daemon=True, name="jobs").start()
