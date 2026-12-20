"""Vælger de billeder, der bruges til 3D: skarpe billeder, jævnt fordelt over optagelsen."""
from __future__ import annotations

import json
import os

import cv2
import numpy as np


def sharpness(gray: np.ndarray) -> float:
    """Variansen af Laplace-billedet: høj = skarpt, lav = uskarpt (bevægelse)."""
    return float(cv2.Laplacian(gray, cv2.CV_64F).var())


def pick_evenly(times: list[float], scores: list[float], count: int) -> list[int]:
    """
    Vælger `count` indeks fordelt jævnt over optagelsen: den deles i `count` lige store stykker,
    og fra hvert stykke tages det skarpeste billede. Rent, så det kan testes.
    """
    n = len(times)
    if n <= count:
        return list(range(n))
    edges = np.linspace(0, n, count + 1).astype(int)
    return [max(range(edges[k], max(edges[k] + 1, edges[k + 1])), key=lambda i: scores[i]) for k in range(count)]


def video_frames(path: str, max_frames: int, long_side: int = 1280) -> tuple[list[np.ndarray], list[float]]:
    """Læser videoen, tager ca. 4 billeder i sekundet og vælger de skarpeste jævnt fordelt (RGB)."""
    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    step = max(1, int(round(fps / 4)))
    cand, times, scores = [], [], []
    i = 0
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        if i % step == 0:
            h, w = frame.shape[:2]
            s = long_side / max(h, w)
            if s < 1:
                frame = cv2.resize(frame, (int(w * s), int(h * s)), interpolation=cv2.INTER_AREA)
            cand.append(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
            times.append(i / fps * 1000.0)
            scores.append(sharpness(cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)))
        i += 1
    cap.release()
    keep = pick_evenly(times, scores, max_frames)
    return [cand[k] for k in keep], [times[k] for k in keep]


def ar_frames(folder: str, max_frames: int) -> tuple[list[np.ndarray], list[dict]]:
    """Billederne fra AR-optagelsen med deres indeks (tid, position, størrelse)."""
    with open(os.path.join(folder, "frames.json")) as f:
        index = json.load(f)["frames"]
    imgs, metas, scores = [], [], []
    for m in index:
        img = cv2.imread(os.path.join(folder, m["name"]))
        if img is None:
            continue
        imgs.append(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
        metas.append(m)
        scores.append(sharpness(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)))
    keep = pick_evenly([m["t"] for m in metas], scores, max_frames)
    return [imgs[k] for k in keep], [metas[k] for k in keep]
