# PolyPlans GPU-server: sløring, 3D, plantegning, dansk tale til tekst og søgning.
# Bygges og køres på en europæisk GPU-server (fx Elastx i Stockholm). Se docs/operations/gpu-worker.md.
FROM pytorch/pytorch:2.5.1-cuda12.4-cudnn9-runtime

RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg git libgl1 libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
# Depth Anything 3 uden dens værktøjsafhængigheder (se requirements-da3.txt)
COPY requirements-da3.txt .
RUN grep -v '^depth-anything-3' requirements-da3.txt | pip install --no-cache-dir -r /dev/stdin \
    && pip install --no-cache-dir --no-deps "$(grep '^depth-anything-3' requirements-da3.txt)"

COPY worker ./worker
COPY scripts ./scripts

# Modellerne hentes til /models (en volumen), så de ikke hentes ved hver start.
ENV HF_HOME=/models/hf \
    WORK_DIR=/tmp/polyplan-jobs \
    PYTHONUNBUFFERED=1
RUN useradd --create-home --uid 10001 worker && mkdir -p /models /tmp/polyplan-jobs && chown -R worker /models /tmp/polyplan-jobs
USER worker

EXPOSE 8080
CMD ["uvicorn", "worker.app:app", "--host", "0.0.0.0", "--port", "8080", "--workers", "1"]
