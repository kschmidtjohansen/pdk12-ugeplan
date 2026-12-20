"""
Henter alle modeller fra Hugging Face til HF_HOME én gang (kør i containeren med /models som volumen):

    docker run --rm -v polyplan-models:/models polyplan-gpu python -m scripts.download_models

EgoBlur hentes ikke her: Meta udgiver vægtene på projectaria.com (Apache 2.0). Læg ego_blur_face.jit og
ego_blur_lp.jit i /models/egoblur/ og sæt EGOBLUR_FACE_MODEL og EGOBLUR_LP_MODEL.
"""
from huggingface_hub import snapshot_download

MODELS = [
    "facebook/map-anything-apache",  # Apache 2.0 (IKKE facebook/map-anything, som er CC BY-NC)
    "facebook/sam2.1-hiera-large",  # Apache 2.0
    "PekingU/rtdetr_v2_r18vd",  # Apache 2.0
    "CoRal-project/roest-v3-whisper-1.5b",  # tilpasset OpenRAIL: erhverv tilladt (ikke stemmesyntese/biometri)
    "intfloat/multilingual-e5-small",  # MIT
    "depth-anything/DA3-BASE",  # Apache 2.0 (IKKE DA3-LARGE/GIANT/NESTED, som er CC BY-NC)
    "depth-anything/DA3METRIC-LARGE",  # Apache 2.0
]

if __name__ == "__main__":
    for repo in MODELS:
        print("Henter", repo)
        snapshot_download(repo)
    print("Færdig")
