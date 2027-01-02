"""
Geometri fra iPhone-video med Depth Anything 3 (ByteDance, kun Apache 2.0-modellerne).

DA3-BASE giver dybde, kameraernes vej og kameradata ud fra mange billeder, men ikke i meter.
DA3METRIC-LARGE giver dybde i meter fra ét billede ad gangen. Ligesom DA3's egen "Nested"-model
(som er CC BY-NC og derfor ikke må bruges) skaleres BASE til meter med én faktor fundet ved mindste
kvadraters metode over de sikre pixels. Vælges med VIDEO_GEOMETRY=da3; standard er MapAnything.

Modellernes licenser: depth-anything/DA3-BASE og depth-anything/DA3METRIC-LARGE er Apache 2.0.
Brug aldrig DA3-LARGE, DA3-GIANT eller DA3NESTED (CC BY-NC).
"""
from __future__ import annotations

import numpy as np

BASE_ID = "depth-anything/DA3-BASE"
METRIC_ID = "depth-anything/DA3METRIC-LARGE"
CANONICAL_FOCAL = 300.0  # DA3METRIC: meter = fokallængde * output / 300
PROCESS_RES = 504


def as44(m: np.ndarray) -> np.ndarray:
    """(N,3,4) eller (N,4,4) → (N,4,4)."""
    m = np.asarray(m, dtype=np.float64)
    if m.shape[-2:] == (4, 4):
        return m.copy()
    out = np.tile(np.eye(4), (m.shape[0], 1, 1))
    out[:, :3, :4] = m
    return out


def metric_scale(depth: np.ndarray, conf: np.ndarray | None, metric_raw: np.ndarray, intrinsics: np.ndarray,
                 min_pixels: int = 500) -> float:
    """
    Faktor s, så s * depth ≈ metrisk dybde. Kun pixels med mindst median-sikkerhed og gyldig dybde i begge.
    depth, conf, metric_raw: (N,H,W). intrinsics: (N,3,3) i samme opløsning som dybden.
    """
    focal = (intrinsics[:, 0, 0] + intrinsics[:, 1, 1]) / 2.0
    metric = metric_raw * (focal[:, None, None] / CANONICAL_FOCAL)
    ok = np.isfinite(depth) & np.isfinite(metric) & (depth > 1e-3) & (metric > 1e-2)
    if conf is not None and ok.any():
        ok &= conf >= np.median(conf[ok])
    if int(ok.sum()) < min_pixels:
        raise ValueError("Der er for lidt sikker dybde i videoen til at sætte målestokken.")
    d, m = depth[ok].astype(np.float64), metric[ok].astype(np.float64)
    return float(np.dot(m, d) / max(np.dot(d, d), 1e-12))


def backproject(depth: np.ndarray, intrinsics: np.ndarray, w2c: np.ndarray, images: np.ndarray,
                conf: np.ndarray | None = None, conf_percentile: float = 40.0, stride: int = 2) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Dybde → punkter i verden (meter), farver og cam2world pr. billede (OpenCV-akser)."""
    n, h, w = depth.shape
    c2w = np.linalg.inv(as44(w2c))
    thr = np.percentile(conf[np.isfinite(conf)], conf_percentile) if conf is not None else None
    vs, us = np.mgrid[0:h:stride, 0:w:stride]
    pix = np.stack([us.ravel(), vs.ravel(), np.ones(us.size)], axis=0).astype(np.float64)
    pts, cols = [], []
    for i in range(n):
        d = depth[i, ::stride, ::stride].ravel()
        ok = np.isfinite(d) & (d > 0)
        if thr is not None:
            ok &= conf[i, ::stride, ::stride].ravel() >= thr
        if not ok.any():
            continue
        rays = np.linalg.inv(intrinsics[i]) @ pix[:, ok]
        xc = np.vstack([rays * d[ok], np.ones(int(ok.sum()))])
        pts.append((c2w[i] @ xc)[:3].T)
        cols.append(images[i, ::stride, ::stride].reshape(-1, 3)[ok])
    if not pts:
        raise ValueError("Videoen gav ingen brugbar dybde.")
    return np.concatenate(pts).astype(np.float32), np.concatenate(cols).astype(np.uint8), c2w


class DA3Reconstructor:
    """Samme brug som geometry.Reconstructor: run(billeder) → {points, colors, cam2world, scale}."""

    def __init__(self, device: str = "cuda"):
        from depth_anything_3.api import DepthAnything3

        self.base = DepthAnything3.from_pretrained(BASE_ID).to(device).eval()
        self.metric = DepthAnything3.from_pretrained(METRIC_ID).to(device).eval()

    def run(self, images: list[np.ndarray], intrinsics=None, cam2world=None) -> dict:
        import cv2
        import torch

        with torch.no_grad():
            p = self.base.inference(images, process_res=PROCESS_RES)
            m = self.metric.inference(images, process_res=PROCESS_RES)
        depth, conf, ixt = np.asarray(p.depth), np.asarray(p.conf) if p.conf is not None else None, np.asarray(p.intrinsics)
        raw = np.asarray(m.depth)
        if raw.shape != depth.shape:
            raw = np.stack([cv2.resize(r, (depth.shape[2], depth.shape[1]), interpolation=cv2.INTER_LINEAR) for r in raw])
        s = metric_scale(depth, conf, raw, ixt)
        w2c = as44(p.extrinsics)
        w2c[:, :3, 3] *= s
        imgs = np.asarray(p.processed_images)
        if imgs.dtype != np.uint8:
            imgs = np.clip(imgs * (255.0 if imgs.max() <= 1.0 else 1.0), 0, 255).astype(np.uint8)
        points, colors, c2w = backproject(depth * s, ixt, w2c, imgs, conf)
        return {"points": points, "colors": colors, "cam2world": c2w, "scale": s}
