"""
Plantegning ud fra en punktsky: vægge, rum og døre.

Ren numpy/OpenCV, så den kan testes uden GPU. Ingen model: der findes ingen model til
"punktsky -> vægge, døre og vinduer" med licens til erhvervsbrug (se docs/operations/gpu-worker.md).

Fremgangsmåde
1. Punkterne drejes, så "op" er +z. Gulvets højde findes ud fra kameraets højde.
2. Et vandret snit i 1,0-1,9 m over gulvet giver vægpunkterne; de lægges i et gitter på 5 cm.
3. Væggenes hovedretning findes (bygninger er næsten altid retvinklede), og planen drejes efter den.
4. Vægstykker findes som lige linjer i gitteret og rettes til vandret/lodret.
5. Rum: gulvflade minus vægge, delt efter hvor medarbejderen gik mellem "Nyt rum"-mærkerne.
6. Døre: hvor kameraet var, da der blev trykket "Nyt rum", på grænsen mellem to rum.

Resultatet er altid ikke målfast. Serveren (p360-capture) mærker det, uanset hvad der står her.
"""
from __future__ import annotations

import math
import re
from dataclasses import dataclass, field

import cv2
import numpy as np

CELL = 0.05  # m per gittercelle
WALL_BAND = (1.0, 1.9)  # m over gulvet
MIN_WALL_LEN = 0.4  # m
DOOR_WIDTH = (0.6, 1.5)  # m


@dataclass
class PlanInput:
    points: np.ndarray  # (N, 3) verdenskoordinater i meter
    up: np.ndarray  # (3,) enhedsvektor op i samme koordinater
    cam_positions: np.ndarray  # (M, 3) kameraets placering
    cam_times: np.ndarray  # (M,) ms fra optagelsens start
    room_marks: list[float] = field(default_factory=list)  # ms, "Nyt rum"
    known_measure_m: float | None = None
    known_measure_label: str | None = None
    method: str = "ar"  # 'ar' | 'video'


def rotation_to_z(up: np.ndarray) -> np.ndarray:
    """Rotationsmatrix, der fører `up` over i +z."""
    u = up / (np.linalg.norm(up) + 1e-12)
    z = np.array([0.0, 0.0, 1.0])
    v = np.cross(u, z)
    s = np.linalg.norm(v)
    c = float(np.dot(u, z))
    if s < 1e-9:
        return np.eye(3) if c > 0 else np.diag([1.0, -1.0, -1.0])
    vx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + vx + vx @ vx * ((1 - c) / (s * s))


def floor_height(z: np.ndarray, cam_z: np.ndarray) -> float:
    """Gulvet: den tætteste vandrette flade 0,6-2,2 m under kameraet (telefonen holdes i brysthøjde)."""
    cam = float(np.median(cam_z)) if len(cam_z) else float(np.percentile(z, 50))
    below = z[(z < cam - 0.6) & (z > cam - 2.2)]
    if len(below) < 50:
        return float(np.percentile(z, 2))
    hist, edges = np.histogram(below, bins=np.arange(cam - 2.2, cam - 0.6 + 0.02, 0.02))
    i = int(np.argmax(hist))
    return float((edges[i] + edges[i + 1]) / 2)


def dominant_angle(xy: np.ndarray, step_deg: float = 0.5) -> float:
    """
    Væggenes hovedretning i radianer (0 til pi/2). Prøver vinkler i trin på en halv grad og vælger den,
    hvor punkterne samler sig skarpest i lige linjer langs x og y (retvinklede bygninger).
    """
    if len(xy) > 30000:
        xy = xy[np.random.default_rng(0).choice(len(xy), 30000, replace=False)]
    xy = xy - xy.mean(axis=0)
    best, best_score = 0.0, -1.0
    for deg in np.arange(0.0, 90.0, step_deg):
        a = math.radians(deg)
        c, s = math.cos(a), math.sin(a)
        u = xy[:, 0] * c + xy[:, 1] * s
        v = -xy[:, 0] * s + xy[:, 1] * c
        score = 0.0
        for w in (u, v):
            hist = np.bincount(np.floor((w - w.min()) / CELL).astype(int))
            score += float((hist.astype(np.float64) ** 2).sum())
        if score > best_score:
            best, best_score = a, score
    return best


def _rasterize(xy: np.ndarray, origin: np.ndarray, shape: tuple[int, int]) -> np.ndarray:
    ij = np.floor((xy - origin) / CELL).astype(int)
    ok = (ij[:, 0] >= 0) & (ij[:, 1] >= 0) & (ij[:, 0] < shape[1]) & (ij[:, 1] < shape[0])
    img = np.zeros(shape, np.float32)
    np.add.at(img, (ij[ok, 1], ij[ok, 0]), 1)
    return img


def _segments(wall: np.ndarray) -> list[tuple[float, float, float, float]]:
    """Vandrette og lodrette vægstykker i et retvinklet gitter (celler)."""
    out: list[tuple[float, float, float, float]] = []
    min_len = int(MIN_WALL_LEN / CELL)
    for axis in (0, 1):  # 0: vandrette (rækker), 1: lodrette (søjler)
        img = wall if axis == 0 else wall.T
        # en væg er nogle få celler tyk: læg nabo-rækker sammen
        rows = np.where(img.sum(axis=1) >= min_len)[0]
        used = np.zeros(img.shape[0], bool)
        for r in rows:
            if used[r]:
                continue
            band = slice(max(0, r - 2), min(img.shape[0], r + 3))
            line = img[band].any(axis=0)
            # luk små huller (under 15 cm), så en væg med lidt støj forbliver én væg
            line = cv2.morphologyEx(line.astype(np.uint8)[None, :], cv2.MORPH_CLOSE, np.ones((1, 3), np.uint8))[0].astype(bool)
            weight = img[band].sum(axis=1)
            center = band.start + float(np.average(np.arange(len(weight)), weights=weight + 1e-6))
            used[band] = True
            start = None
            for c in range(len(line) + 1):
                on = c < len(line) and line[c]
                if on and start is None:
                    start = c
                elif not on and start is not None:
                    if c - start >= min_len:
                        if axis == 0:
                            out.append((start, center, c, center))
                        else:
                            out.append((center, start, center, c))
                    start = None
    return [(x1 * CELL, y1 * CELL, x2 * CELL, y2 * CELL) for x1, y1, x2, y2 in out]


def _door_near(wall: np.ndarray, i: int, j: int, reach: float = 0.8) -> tuple[float, float, float, str] | None:
    """
    Finder en åbning i en væg tæt på (i, j): man trykker "Nyt rum" i eller lige efter døren.
    En åbning tæller kun, hvis linjen omkring den er væg (mindst 60 % væg inden for 1 m på hver side),
    så en linje tværs gennem et rum ikke forveksles med en dør.
    """
    best = None
    r = int(reach / CELL)
    side = int(1.0 / CELL)
    h, w = wall.shape
    for orient in ("h", "v"):
        for off in range(-r, r + 1):
            if orient == "h":
                row = j + off
                if not 0 <= row < h:
                    continue
                line, pos = wall[max(0, row - 1):row + 2, :].any(axis=0), i
            else:
                col = i + off
                if not 0 <= col < w:
                    continue
                line, pos = wall[:, max(0, col - 1):col + 2].any(axis=1), j
            if not 0 <= pos < len(line) or line[pos]:
                continue
            a = pos
            while a > 0 and not line[a]:
                a -= 1
            b = pos
            while b < len(line) - 1 and not line[b]:
                b += 1
            if not (line[a] and line[b]):
                continue
            width = (b - a - 1) * CELL
            if not DOOR_WIDTH[0] <= width <= DOOR_WIDTH[1]:
                continue
            left, right = line[max(0, a - side):a + 1], line[b:b + side + 1]
            if left.mean() < 0.6 or right.mean() < 0.6:
                continue
            mid = (a + b) / 2
            cand = (abs(off), width, (mid, row) if orient == "h" else (col, mid), orient)
            if best is None or cand[:2] < best[:2]:
                best = cand
    if not best:
        return None
    (cx, cy), width, orient = best[2], best[1], best[3]
    return float(cx), float(cy), float(width), orient


def _seal(wall: np.ndarray, max_gap: float = 2.0) -> np.ndarray:
    """
    Lukker døre og vinduer i væglinjerne (huller op til `max_gap` mellem to lange vægstykker),
    så rummene bliver lukkede flader. Korte krydsninger (en væg på tværs) lukkes ikke, så smalle
    gange ikke fyldes ud.
    """
    sealed = wall.copy()
    min_run, gap = int(MIN_WALL_LEN / CELL), int(max_gap / CELL)
    for axis in (0, 1):
        img = sealed if axis == 0 else sealed.T
        src = wall if axis == 0 else wall.T
        for r in range(src.shape[0]):
            line = src[max(0, r - 1):r + 2].any(axis=0)
            if line.sum() < min_run:
                continue
            runs, start = [], None
            for c in range(len(line) + 1):
                on = c < len(line) and line[c]
                if on and start is None:
                    start = c
                elif not on and start is not None:
                    runs.append((start, c))
                    start = None
            long_runs = [(a, b) for a, b in runs if b - a >= min_run]
            for (a1, b1), (a2, b2) in zip(long_runs, long_runs[1:]):
                if a2 - b1 <= gap:
                    img[r, b1:a2] = 1
    return sealed


def _scale_factor(doors: list[dict], known: float | None, label: str | None) -> float | None:
    """Brug et kendt dørmål til at rette målestokken, men kun når det er rimeligt (±25 %)."""
    if not known or not doors or not label or not re.search(r"d[øo]r|door", label, re.I):
        return None
    widths = sorted(d["widthM"] for d in doors)
    ratio = known / widths[len(widths) // 2]
    return ratio if 0.75 <= ratio <= 1.33 else None


def build_plan(p: PlanInput) -> dict:
    if len(p.points) < 500:
        raise ValueError("For få punkter til en plantegning.")
    R = rotation_to_z(p.up)
    pts = p.points @ R.T
    cams = p.cam_positions @ R.T if len(p.cam_positions) else np.zeros((0, 3))
    floor = floor_height(pts[:, 2], cams[:, 2] if len(cams) else np.array([]))
    h = pts[:, 2] - floor
    ceiling = float(np.percentile(h[h > 1.5], 95)) if (h > 1.5).sum() > 50 else 2.5
    top = min(WALL_BAND[1], ceiling - 0.15)
    wall_pts = pts[(h > WALL_BAND[0]) & (h < top), :2]
    floor_pts = pts[np.abs(h) < 0.08, :2]
    if len(wall_pts) < 100:
        raise ValueError("Ingen vægge fundet. Gik du langs væggene?")

    # 1) hovedretning, og drej planen efter den
    theta = dominant_angle(wall_pts)
    c, s = math.cos(-theta), math.sin(-theta)
    rot2 = np.array([[c, -s], [s, c]])
    wall_xy = wall_pts @ rot2.T
    floor_xy = floor_pts @ rot2.T if len(floor_pts) else np.zeros((0, 2))
    cam_xy = cams[:, :2] @ rot2.T if len(cams) else np.zeros((0, 2))

    lo = np.percentile(wall_xy, 0.5, axis=0) - 0.3
    hi = np.percentile(wall_xy, 99.5, axis=0) + 0.3
    shape = (int((hi[1] - lo[1]) / CELL) + 1, int((hi[0] - lo[0]) / CELL) + 1)
    wall_count = _rasterize(wall_xy, lo, shape)
    # vægge ses meget forskelligt tæt (nær eller fjern); tærsklen er en lille del af de tætteste celler
    thresh = max(2.0, 0.1 * float(np.percentile(wall_count[wall_count > 0], 90))) if (wall_count > 0).any() else 2.0
    wall = (wall_count >= thresh).astype(np.uint8)
    # fjern løse celler (støj), men behold tynde vægge (en væg er ofte kun én celle tyk)
    n, comp, stats, _ = cv2.connectedComponentsWithStats(wall, connectivity=8)
    small = np.where(stats[:, cv2.CC_STAT_AREA] < int(MIN_WALL_LEN / CELL))[0]
    wall[np.isin(comp, small[small > 0])] = 0

    # 2) rummenes flade: det, væggene lukker inde (døre og vinduer lukket), og hvor man har gået.
    #    Gulvet midt i et rum ses ikke altid (kameraet peger mod væggene), så flade-fyld er mere sikkert.
    wall_thick = cv2.dilate(wall, np.ones((3, 3), np.uint8))
    sealed = cv2.dilate(_seal(wall), np.ones((3, 3), np.uint8))
    seen = (_rasterize(floor_xy, lo, shape) > 0).astype(np.uint8) if len(floor_xy) else np.zeros(shape, np.uint8)
    walked = np.zeros(shape, np.uint8)
    for x, y in cam_xy:
        i, j = int((x - lo[0]) / CELL), int((y - lo[1]) / CELL)
        if 0 <= i < shape[1] and 0 <= j < shape[0]:
            cv2.circle(walked, (i, j), int(0.4 / CELL), 1, -1)
    # bygningens omrids: den konvekse skal om væggene; hjørner, man ikke har set, lukkes af den
    ys, xs = np.nonzero(wall)
    hull = np.zeros(shape, np.uint8)
    if len(xs) >= 3:
        cv2.fillConvexPoly(hull, cv2.convexHull(np.c_[xs, ys].astype(np.int32)), 1)
    hull = cv2.erode(hull, np.ones((3, 3), np.uint8))
    n, comp = cv2.connectedComponents(((sealed == 0) & (hull > 0)).astype(np.uint8), connectivity=4)
    inside = [k for k in range(1, n) if (walked[comp == k] > 0).any()]
    if inside:
        interior = np.isin(comp, inside)
    else:
        # væggene slutter ikke tæt (åben plan): brug det sete gulv og vejen, lukket for huller
        free = cv2.morphologyEx(np.maximum(seen, walked), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
        interior = (free > 0) & (wall_thick == 0)
        sealed = wall_thick

    # 3) rum: frø fra kameraets vej mellem "Nyt rum"-mærkerne
    bounds = [0.0, *sorted(p.room_marks), float("inf")]
    markers = np.zeros(shape, np.int32)
    for k in range(len(bounds) - 1):
        sel = (p.cam_times >= bounds[k]) & (p.cam_times < bounds[k + 1]) if len(p.cam_times) else np.zeros(0, bool)
        seg = cam_xy[sel] if len(cam_xy) else np.zeros((0, 2))
        # undgå frø lige ved døren: brug den midterste del af turen i rummet
        if len(seg) > 6:
            seg = seg[len(seg) // 5: -max(1, len(seg) // 5)]
        for x, y in seg:
            i, j = int((x - lo[0]) / CELL), int((y - lo[1]) / CELL)
            if 0 <= i < shape[1] and 0 <= j < shape[0] and interior[j, i]:
                markers[j, i] = k + 1
    if markers.max() == 0:
        n, comp = cv2.connectedComponents(interior.astype(np.uint8))
        markers = comp.astype(np.int32)
    barrier = np.dstack([sealed * 255] * 3).astype(np.uint8)
    ws = markers.copy()
    ws[~interior] = 0
    ws[sealed > 0] = 0
    cv2.watershed(barrier, ws)
    ws[~interior] = 0

    rooms = []
    for label in sorted(set(np.unique(ws)) - {0, -1}):
        mask = (ws == label).astype(np.uint8)
        # rummet går ud til væggens inderside: læg den bort-dilaterede kant (5 cm) til igen
        grown = cv2.dilate(mask, np.ones((3, 3), np.uint8), iterations=1)
        mask = (grown.astype(bool) & ((ws == label) | (ws <= 0))).astype(np.uint8)
        area = float(mask.sum()) * CELL * CELL
        if area < 1.0:
            continue
        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        cnt = max(contours, key=cv2.contourArea)
        poly = cv2.approxPolyDP(cnt, 2, True)[:, 0, :].astype(float)
        rooms.append({"label": int(label), "polygon": (poly * CELL).round(3).tolist(), "areaM2": round(area, 1)})
    rooms.sort(key=lambda r: r["label"])
    for n, r in enumerate(rooms, 1):
        r["id"] = n
        r["name"] = f"Rum {n}"

    # 4) døre ved "Nyt rum"-mærkerne
    doors = []
    for t in sorted(p.room_marks):
        if not len(p.cam_times):
            break
        k = int(np.argmin(np.abs(p.cam_times - t)))
        x, y = cam_xy[k]
        # åbningens bredde måles på alle celler med punkter, så kanterne ikke æder af døren
        d = _door_near((wall_count > 0).astype(np.uint8), int((x - lo[0]) / CELL), int((y - lo[1]) / CELL))
        if d:
            cx, cy, width, orient = d
            doors.append({"x": round(cx * CELL, 3), "y": round(cy * CELL, 3), "widthM": round(width, 2), "wall": orient})

    walls = [[round(float(v), 3) for v in seg] for seg in _segments(wall)]

    scale = _scale_factor(doors, p.known_measure_m, p.known_measure_label)
    if scale:
        walls = [[round(v * scale, 3) for v in w] for w in walls]
        for r in rooms:
            r["polygon"] = [[round(a * scale, 3), round(b * scale, 3)] for a, b in r["polygon"]]
            r["areaM2"] = round(r["areaM2"] * scale * scale, 1)
        for d in doors:
            d.update(x=round(d["x"] * scale, 3), y=round(d["y"] * scale, 3), widthM=round(d["widthM"] * scale, 2))

    k = scale or 1.0
    return {
        "version": 1,
        "unit": "m",
        "method": p.method,
        "scaleSource": "known-measure" if scale else ("ar" if p.method == "ar" else "model"),
        "bounds": {"w": round(shape[1] * CELL * k, 2), "h": round(shape[0] * CELL * k, 2)},
        "ceilingHeightM": round(ceiling * k, 2),
        "walls": walls,
        "rooms": [{k2: v for k2, v in r.items() if k2 != "label"} for r in rooms],
        "doors": doors,
    }
