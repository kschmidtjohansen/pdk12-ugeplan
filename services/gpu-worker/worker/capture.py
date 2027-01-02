"""
Ét job fra p360-capture: hent → slør → 3D → plantegning og model → svar.

Rækkefølgen er fast: billederne sløres, før de bruges til noget andet, og intet usløret billede
forlader serveren. Arbejdsmappen slettes, når jobbet er færdigt, også ved fejl.
"""
from __future__ import annotations

import json
import os
import shutil
from dataclasses import dataclass
from typing import Callable, Protocol

import numpy as np

from .fetch import download_all
from .floorplan import PlanInput, build_plan
from .frames import ar_frames, video_frames
from .geometry import intrinsics_from_projection, up_from_cameras, voxel_downsample, webxr_pose_to_cv
from .model3d import export_glb, to_gltf_axes


class BlurFn(Protocol):
    def __call__(self, rgb: np.ndarray) -> tuple[np.ndarray, dict]: ...


class ReconFn(Protocol):
    def run(self, images: list[np.ndarray], intrinsics: list[np.ndarray] | None = None, cam2world: list[np.ndarray] | None = None) -> dict: ...


@dataclass
class Tools:
    blur: BlurFn
    recon: ReconFn | None
    get: Callable[[str], bytes]
    put: Callable[[str, bytes, str], None]
    allowed_download_prefix: str
    work_dir: str
    max_frames: int
    # Valgfri geometri kun til video (DA3); ellers bruges recon (MapAnything).
    video_recon: ReconFn | None = None


def points_from_depth_grid(depth_mm: np.ndarray, width: int, height: int, proj: list[float], cam2world: np.ndarray) -> np.ndarray:
    """
    Et dybdegitter fra AR (width x height celler, millimeter, midten af hver celle i normaliserede
    billedkoordinater med origo øverst til venstre) til punkter i verden.
    """
    K = intrinsics_from_projection(proj, 1, 1)
    u = (np.arange(width) + 0.5) / width
    v = (np.arange(height) + 0.5) / height
    uu, vv = np.meshgrid(u, v)
    d = depth_mm.reshape(height, width).astype(np.float64) / 1000.0
    ok = (d > 0.2) & (d < 8.0)
    x = (uu - K[0, 2]) / K[0, 0] * d
    y = (vv - K[1, 2]) / K[1, 1] * d
    cam = np.c_[x[ok], y[ok], d[ok], np.ones(ok.sum())]
    return (cam2world @ cam.T).T[:, :3]


def _read_json(folder: str, name: str) -> dict:
    with open(os.path.join(folder, name)) as f:
        return json.load(f)


def _ar_geometry(folder: str, t: Tools, stats: dict) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    poses = _read_json(folder, "poses.json")
    rows = poses["poses"]
    proj = poses.get("projection")
    if not rows or not proj:
        raise ValueError("Optagelsen har ingen positioner fra AR.")
    tracked = [r for r in rows if r[1]]
    cam_pos = np.array([r[2:5] for r in tracked])
    cam_times = np.array([r[0] for r in tracked], float)

    # grov dybde fra AR (findes altid, også uden billeder)
    pts, cols = [], []
    if os.path.exists(os.path.join(folder, "depth.json")):
        dj = _read_json(folder, "depth.json")
        depth = np.fromfile(os.path.join(folder, "depth.bin"), dtype=np.uint16)
        n = dj["width"] * dj["height"]
        for fr in dj["frames"]:
            row = rows[fr["pose"]] if 0 <= fr["pose"] < len(rows) else None
            if not row or not row[1]:
                continue
            grid = depth[fr["offset"]:fr["offset"] + n]
            if len(grid) == n:
                p = points_from_depth_grid(grid, dj["width"], dj["height"], proj, webxr_pose_to_cv(row))
                pts.append(p)
                cols.append(np.full((len(p), 3), 160, np.uint8))
    stats["depthPoints"] = int(sum(len(p) for p in pts))

    # tæt geometri og farver fra billederne, hvis browseren gav adgang til kameraet
    if t.recon and os.path.exists(os.path.join(folder, "frames.json")):
        imgs, metas = ar_frames(folder, t.max_frames)
        imgs = [t.blur(img)[0] for img in imgs]
        stats["frames"] = len(imgs)
        if imgs:
            K = [intrinsics_from_projection(proj, m["w"], m["h"]) for m in metas]
            c2w = [webxr_pose_to_cv(rows[m["pose"]]) for m in metas]
            out = t.recon.run(imgs, K, c2w)
            pts.append(out["points"])
            cols.append(out["colors"])
    if not pts:
        raise ValueError("Optagelsen har hverken dybde eller billeder.")
    # WebXR's "local" rum har lodret y-akse (tyngdekraften)
    return np.concatenate(pts), np.concatenate(cols), cam_pos, cam_times, np.array([0.0, 1.0, 0.0])


def _video_geometry(folder: str, manifest: dict, t: Tools, stats: dict):
    video = next((f["name"] for f in manifest["files"] if f["name"].startswith("video.")), None)
    if not video:
        raise ValueError("Optagelsen har ingen video.")
    recon = t.video_recon or t.recon
    if not recon:
        raise ValueError("3D-modellen er ikke indlæst på serveren.")
    imgs, times = video_frames(os.path.join(folder, video), t.max_frames)
    if len(imgs) < 8:
        raise ValueError("Videoen er for kort til en plantegning.")
    imgs = [t.blur(img)[0] for img in imgs]
    stats["frames"] = len(imgs)
    out = recon.run(imgs)
    stats["geometry"] = "da3" if t.video_recon else "mapanything"
    if "scale" in out:
        stats["da3Scale"] = round(float(out["scale"]), 4)
    c2w = out["cam2world"]
    return out["points"], out["colors"], c2w[:, :3, 3], np.array(times, float), up_from_cameras(c2w)


def run_capture(job: dict, t: Tools) -> dict:
    """Returnerer svaret til p360-capture: {ok, plan?, model?, stats} eller {ok: False, error}."""
    cid = str(job["id"])
    folder = os.path.join(t.work_dir, cid)
    os.makedirs(folder, exist_ok=True)
    stats: dict = {}
    try:
        manifest = download_all(job["files"], folder, t.get, t.allowed_download_prefix)
        mode, purpose = job.get("mode") or manifest.get("mode"), job.get("purpose") or manifest.get("purpose", "both")
        if mode == "ar":
            points, colors, cam_pos, cam_times, up = _ar_geometry(folder, t, stats)
        elif mode == "video":
            points, colors, cam_pos, cam_times, up = _video_geometry(folder, manifest, t, stats)
        else:
            raise ValueError("Ukendt optagetype.")
        stats["points"] = int(len(points))

        result: dict = {"ok": True, "id": cid, "stats": stats}
        if purpose in ("both", "plan"):
            result["plan"] = build_plan(PlanInput(
                points=points, up=up, cam_positions=cam_pos, cam_times=cam_times,
                room_marks=[float(x) for x in manifest.get("roomMarks", [])],
                known_measure_m=manifest.get("knownMeasureM"), known_measure_label=manifest.get("knownMeasureLabel"),
                method=mode,
            ))
        if purpose in ("both", "model"):
            target = (job.get("uploads") or {}).get("model")
            if not target or not target.get("url"):
                raise ValueError("Der mangler et sted at gemme 3D-modellen.")
            p, c = voxel_downsample(points, colors, 0.02)
            glb = export_glb(to_gltf_axes(p, up), c)
            t.put(target["url"], glb, "model/gltf-binary")
            result["model"] = {"path": target["path"], "bytes": len(glb), "points": int(len(p))}
        return result
    except Exception as e:  # noqa: BLE001 - fejlen sendes til PolyPlan som tekst
        msg = str(e) if isinstance(e, ValueError) else "Behandlingen fejlede på serveren."
        return {"ok": False, "id": cid, "error": msg[:300], "stats": stats}
    finally:
        shutil.rmtree(folder, ignore_errors=True)
