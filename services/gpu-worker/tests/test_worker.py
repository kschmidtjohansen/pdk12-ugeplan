import json
import math
import os

import numpy as np
import pytest

from worker.capture import Tools, points_from_depth_grid, run_capture
from worker.embed import prefixed
from worker.fetch import download_all, plan_downloads
from worker.frames import pick_evenly
from worker.geometry import intrinsics_from_projection, up_from_cameras, voxel_downsample, webxr_pose_to_cv
from worker.speech import suffix_for, tidy

BASE = "https://x.supabase.co/storage/v1/object/sign/p360-captures/"


def proj(fx=0.8, fy=0.8, cx=0.5, cy=0.5):
    """OpenGL-projektion (søjle for søjle) for et normaliseret billede 1x1."""
    p = [0.0] * 16
    p[0], p[5], p[8], p[9] = 2 * fx, 2 * fy, 1 - 2 * cx, 2 * cy - 1
    p[10], p[11], p[14] = -1.0, -1.0, -0.2
    return p


def test_intrinsics_fra_projektion():
    K = intrinsics_from_projection(proj(0.7, 0.9, 0.48, 0.52), 1280, 960)
    assert K[0, 0] == pytest.approx(0.7 * 1280)
    assert K[1, 1] == pytest.approx(0.9 * 960)
    assert K[0, 2] == pytest.approx(0.48 * 1280)
    assert K[1, 2] == pytest.approx(0.52 * 960)


def test_webxr_til_opencv():
    # uden drejning kigger WebXR-kameraet ad -z; i OpenCV er kameraets +z fremad
    m = webxr_pose_to_cv([0, 1, 1.0, 1.4, 2.0, 0, 0, 0, 1])
    assert m[:3, 3] == pytest.approx([1.0, 1.4, 2.0])
    assert m[:3, 2] == pytest.approx([0, 0, -1])  # fremad
    assert m[:3, 1] == pytest.approx([0, -1, 0])  # ned
    assert up_from_cameras(np.stack([m, m])) == pytest.approx([0, 1, 0])


def test_vaelger_skarpe_billeder_jaevnt():
    times = list(range(100))
    scores = [1.0] * 100
    scores[17] = 9.0
    picked = pick_evenly(times, scores, 10)
    assert len(picked) == 10 and 17 in picked
    assert pick_evenly([0, 1, 2], [1, 1, 1], 10) == [0, 1, 2]


def test_voxel():
    p = np.array([[0.001, 0, 0], [0.002, 0, 0], [1, 1, 1]])
    c = np.array([[10, 10, 10], [30, 30, 30], [200, 0, 0]], np.uint8)
    q, k = voxel_downsample(p, c, 0.02)
    assert len(q) == 2
    assert sorted(k[:, 0].tolist()) == [20, 200]


def test_hent_og_saml_dele(tmp_path):
    files = {
        BASE + "manifest.json": json.dumps({"files": [{"name": "video.mp4", "size": 6}, {"name": "sensors.json", "size": 2}]}).encode(),
        BASE + "video.mp4.p0001": b"def",
        BASE + "video.mp4.p0000": b"abc",
        BASE + "sensors.json": b"{}",
    }
    refs = [{"path": u[len(BASE):], "url": u} for u in files]
    m = download_all(refs, str(tmp_path), files.__getitem__, "https://x.supabase.co/storage/v1/")
    assert m["files"][0]["name"] == "video.mp4"
    assert (tmp_path / "video.mp4").read_bytes() == b"abcdef"


def test_afviser_farlige_stier_og_fremmede_adresser(tmp_path):
    with pytest.raises(ValueError):
        plan_downloads([{"path": "../etc/passwd", "url": BASE}, {"path": "manifest.json", "url": BASE}])
    with pytest.raises(ValueError):
        download_all([{"path": "manifest.json", "url": "https://evil.example/m"}], str(tmp_path), lambda u: b"{}", "https://x.supabase.co/storage/v1/")


def test_dybdegitter_til_punkter():
    m = webxr_pose_to_cv([0, 1, 0, 1.4, 0, 0, 0, 0, 1])
    grid = np.full(4 * 3, 2000, np.uint16)  # alt 2 m væk
    pts = points_from_depth_grid(grid, 4, 3, proj(), m)
    assert len(pts) == 12
    assert pts[:, 2] == pytest.approx(-2.0)  # 2 m foran kameraet, som kigger ad -z


def test_tekster():
    assert tidy("  der er vand i kælderen ") == "Der er vand i kælderen."
    assert tidy("") == ""
    assert suffix_for("audio/mp4;codecs=mp4a") == ".m4a"
    assert prefixed(["a  b"], "query") == ["query: a b"]
    with pytest.raises(ValueError):
        prefixed(["x"], "other")


# ---------- hele AR-forløbet med en syntetisk kasse (4 x 3 m, 2,5 m til loft), uden GPU ----------

def _raycast_box(origin, dirs, lo=np.array([0.0, 0.0, -3.0]), hi=np.array([4.0, 2.5, 0.0])):
    t = np.full(len(dirs), np.inf)
    for axis in range(3):
        for bound in (lo[axis], hi[axis]):
            with np.errstate(divide="ignore", invalid="ignore"):
                tt = (bound - origin[axis]) / dirs[:, axis]
            hit = origin + tt[:, None] * dirs
            inside = np.all((hit >= lo - 1e-6) & (hit <= hi + 1e-6), axis=1)
            ok = (tt > 1e-6) & inside
            t = np.where(ok & (tt < t), tt, t)
    return t


def _synthetic_ar(folder):
    W, H = 24, 18
    P = proj()
    K = intrinsics_from_projection(P, 1, 1)
    poses, frames, depth = [], [], []
    for k in range(240):  # 80 s, rundt langs væggene
        a = k / 240 * 2 * math.pi
        x, z = 2 + 1.2 * math.cos(a), -1.5 + 0.8 * math.sin(a)
        yaw = a + math.pi  # kig udad mod væggen
        q = [0, math.sin(yaw / 2), 0, math.cos(yaw / 2)]
        row = [k * 333, 1, x, 1.4, z, *q]
        poses.append(row)
        m = webxr_pose_to_cv(row)
        u = (np.arange(W) + 0.5) / W
        v = (np.arange(H) + 0.5) / H
        uu, vv = np.meshgrid(u, v)
        rays_cam = np.c_[((uu - K[0, 2]) / K[0, 0]).ravel(), ((vv - K[1, 2]) / K[1, 1]).ravel(), np.ones(W * H)]
        dirs = rays_cam @ m[:3, :3].T
        t = _raycast_box(m[:3, 3], dirs)
        depth.append(np.round(t * 1000).astype(np.uint16))  # t langs en stråle med z=1 i kameraet = dybde
        frames.append({"t": k * 333, "pose": k, "offset": k * W * H})
    os.makedirs(folder, exist_ok=True)
    files = {
        "poses.json": json.dumps({"poses": poses, "projection": P}).encode(),
        "depth.json": json.dumps({"width": W, "height": H, "frames": frames}).encode(),
        "depth.bin": np.concatenate(depth).astype(np.uint16).tobytes(),
    }
    manifest = {"mode": "ar", "purpose": "both", "roomMarks": [], "files": [{"name": n, "size": len(b)} for n, b in files.items()]}
    files["manifest.json"] = json.dumps(manifest).encode()
    return {BASE + n: b for n, b in files.items()}


def test_ar_optagelse_giver_plan_og_model(tmp_path):
    store = _synthetic_ar(str(tmp_path / "src"))
    uploaded = {}
    tools = Tools(
        blur=lambda img: (img, {}), recon=None, get=store.__getitem__,
        put=lambda url, body, ct: uploaded.update({url: (body, ct)}),
        allowed_download_prefix="https://x.supabase.co/storage/v1/", work_dir=str(tmp_path / "work"), max_frames=50,
    )
    cid = "00000000-0000-4000-8000-000000000001"
    job = {"id": cid, "mode": "ar", "purpose": "both", "files": [{"path": u[len(BASE):], "url": u} for u in store],
           "uploads": {"model": {"path": f"captures/{cid}/model.glb", "url": "https://x.supabase.co/storage/v1/object/upload/sign/p360/m"}}}
    res = run_capture(job, tools)
    assert res["ok"], res
    assert len(res["plan"]["rooms"]) == 1
    assert res["plan"]["rooms"][0]["areaM2"] == pytest.approx(12.0, rel=0.2)
    assert res["plan"]["ceilingHeightM"] == pytest.approx(2.5, abs=0.15)
    body, ct = next(iter(uploaded.values()))
    assert ct == "model/gltf-binary" and body[:4] == b"glTF"
    assert res["model"]["path"] == f"captures/{cid}/model.glb"
    assert not os.path.exists(tmp_path / "work" / cid)  # arbejdsmappen er slettet


def test_fejl_sendes_som_tekst(tmp_path):
    tools = Tools(blur=lambda i: (i, {}), recon=None, get=lambda u: b"{}", put=lambda *a: None,
                  allowed_download_prefix="", work_dir=str(tmp_path), max_frames=10)
    res = run_capture({"id": "x", "mode": "ar", "files": [{"path": "manifest.json", "url": "u"}]}, tools)
    assert res["ok"] is False and res["error"]
