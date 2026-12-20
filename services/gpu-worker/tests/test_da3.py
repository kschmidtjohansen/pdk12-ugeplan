import json
import os

import cv2
import numpy as np
import pytest

from worker.capture import Tools, run_capture
from worker.da3 import CANONICAL_FOCAL, as44, backproject, metric_scale

BASE = "https://x.supabase.co/storage/v1/object/sign/p360-captures/c/"


def K(f, w=64, h=48):
    return np.array([[f, 0, w / 2], [0, f, h / 2], [0, 0, 1.0]])


def test_finder_maalestokken():
    rng = np.random.default_rng(1)
    n, h, w, f, true_s = 4, 48, 64, 220.0, 2.7
    depth = rng.uniform(0.5, 3.0, (n, h, w))
    conf = np.ones((n, h, w))
    metric_raw = (true_s * depth) * CANONICAL_FOCAL / f
    # usikre pixels med vild dybde må ikke trække målestokken
    conf[:, :10, :] = 0.01
    metric_raw[:, :10, :] *= 5
    s = metric_scale(depth, conf, metric_raw, np.stack([K(f)] * n))
    assert s == pytest.approx(true_s, rel=1e-6)


def test_for_lidt_dybde_giver_dansk_fejl():
    z = np.zeros((1, 10, 10))
    with pytest.raises(ValueError, match="målestokken"):
        metric_scale(z, None, z, np.stack([K(100, 10, 10)]))


def test_tilbage_til_punkter_i_meter():
    n, h, w = 2, 48, 64
    depth = np.full((n, h, w), 2.0)
    w2c = np.tile(np.eye(4)[:3], (n, 1, 1))  # (N,3,4)
    w2c[1, :3, 3] = [-1.0, 0, 0]  # kamera 2 står 1 m til højre
    imgs = np.full((n, h, w, 3), 128, np.uint8)
    pts, cols, c2w = backproject(depth, np.stack([K(80)] * n), w2c, imgs, conf=None, stride=4)
    assert as44(w2c).shape == (2, 4, 4)
    assert np.allclose(pts[:, 2], 2.0)
    assert c2w[1, 0, 3] == pytest.approx(1.0)
    assert cols.dtype == np.uint8 and len(cols) == len(pts)


def _video(path, frames=40, fps=10):
    vw = cv2.VideoWriter(path, cv2.VideoWriter_fourcc(*"mp4v"), fps, (160, 120))
    rng = np.random.default_rng(2)
    for _ in range(frames):
        vw.write(rng.integers(0, 255, (120, 160, 3), dtype=np.uint8))
    vw.release()
    with open(path, "rb") as f:
        return f.read()


class Box:
    """Falsk DA3: et rum på 4 x 3 m set fra midten."""

    def __init__(self):
        self.calls = 0

    def run(self, images, intrinsics=None, cam2world=None):
        self.calls += 1
        rng = np.random.default_rng(3)
        pts = rng.uniform([-2, -1.2, -1.5], [2, 1.3, 1.5], (5000, 3))
        c2w = np.tile(np.eye(4), (len(images), 1, 1))
        return {"points": pts, "colors": np.full((5000, 3), 200, np.uint8), "cam2world": c2w, "scale": 1.234567}


class Never:
    def run(self, *a, **k):
        raise AssertionError("MapAnything må ikke bruges, når DA3 er valgt til video")


def test_video_bruger_da3_naar_valgt(tmp_path):
    video = _video(str(tmp_path / "v.mp4"))
    files = {"video.mp4": video, "sensors.json": b"{}"}
    manifest = {"mode": "video", "purpose": "model", "files": [{"name": n, "size": len(b)} for n, b in files.items()]}
    files["manifest.json"] = json.dumps(manifest).encode()
    store = {BASE + n: b for n, b in files.items()}
    uploaded = {}
    box = Box()
    tools = Tools(blur=lambda img: (img, {}), recon=Never(), video_recon=box, get=store.__getitem__,
                  put=lambda url, body, ct: uploaded.update({url: body}),
                  allowed_download_prefix="https://x.supabase.co/storage/v1/", work_dir=str(tmp_path / "work"), max_frames=12)
    cid = "00000000-0000-4000-8000-000000000003"
    job = {"id": cid, "mode": "video", "purpose": "model", "files": [{"path": u[len(BASE):], "url": u} for u in store],
           "uploads": {"model": {"path": f"captures/{cid}/model.glb", "url": "https://x.supabase.co/storage/v1/object/upload/sign/p360/m"}}}
    res = run_capture(job, tools)
    assert res["ok"], res
    assert box.calls == 1
    assert res["stats"]["geometry"] == "da3" and res["stats"]["da3Scale"] == pytest.approx(1.2346)
    assert next(iter(uploaded.values()))[:4] == b"glTF"
    assert not os.path.exists(tmp_path / "work" / cid)
