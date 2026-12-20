"""
Fra billeder til en punktsky i meter med MapAnything (Apache 2.0-udgaven).

- AR (Android): telefonens positioner fra WebXR og kameraets data gives med, så målene er i meter fra AR.
- Video (iPhone): kun billeder; MapAnything regner selv målestok (metric scale) og kameraets vej.

Konverteringerne er rene funktioner og testes uden GPU.
"""
from __future__ import annotations

import numpy as np

MODEL_ID = "facebook/map-anything-apache"  # IKKE "facebook/map-anything" (CC BY-NC)


def intrinsics_from_projection(proj: list[float], width: int, height: int) -> np.ndarray:
    """
    WebXR's projektionsmatrix (16 tal, søjle for søjle, OpenGL) til OpenCV-kameradata (3x3) i pixel
    for et billede på width x height.
    """
    p = np.asarray(proj, dtype=np.float64)
    fx = p[0] * width / 2
    fy = p[5] * height / 2
    cx = (1 - p[8]) * width / 2
    cy = (1 + p[9]) * height / 2
    return np.array([[fx, 0, cx], [0, fy, cy], [0, 0, 1.0]])


def quat_to_matrix(qx: float, qy: float, qz: float, qw: float) -> np.ndarray:
    n = np.sqrt(qx * qx + qy * qy + qz * qz + qw * qw) or 1.0
    x, y, z, w = qx / n, qy / n, qz / n, qw / n
    return np.array([
        [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
        [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
        [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
    ])


# WebXR-kamera: x højre, y op, kigger ad -z. OpenCV: x højre, y ned, kigger ad +z.
_FLIP = np.diag([1.0, -1.0, -1.0])


def webxr_pose_to_cv(pose: list[float]) -> np.ndarray:
    """Én række fra poses.json [t, tracked, x, y, z, qx, qy, qz, qw] til OpenCV cam2world (4x4)."""
    _, _, x, y, z, qx, qy, qz, qw = pose
    m = np.eye(4)
    m[:3, :3] = quat_to_matrix(qx, qy, qz, qw) @ _FLIP
    m[:3, 3] = [x, y, z]
    return m


def up_from_cameras(cam2world: np.ndarray) -> np.ndarray:
    """
    "Op" i verden ud fra kameraerne: telefonen holdes lodret, så kameraets y-akse (OpenCV: ned)
    peger mod gulvet. Gennemsnittet af -y over alle billeder giver op.
    """
    downs = cam2world[:, :3, 1]
    up = -downs.mean(axis=0)
    return up / (np.linalg.norm(up) + 1e-12)


def nearest_pose_index(times: np.ndarray, t: float) -> int:
    return int(np.argmin(np.abs(times - t)))


def voxel_downsample(points: np.ndarray, colors: np.ndarray, size: float = 0.02, limit: int = 2_000_000) -> tuple[np.ndarray, np.ndarray]:
    """Én punkt pr. terning på `size` meter (gennemsnit af farverne), højst `limit` punkter."""
    if len(points) == 0:
        return points, colors
    keys = np.floor(points / size).astype(np.int64)
    _, inv, counts = np.unique(keys, axis=0, return_inverse=True, return_counts=True)
    inv = inv.reshape(-1)
    out_p = np.zeros((counts.size, 3))
    out_c = np.zeros((counts.size, 3))
    np.add.at(out_p, inv, points)
    np.add.at(out_c, inv, colors.astype(np.float64))
    out_p /= counts[:, None]
    out_c /= counts[:, None]
    if len(out_p) > limit:
        keep = np.random.default_rng(0).choice(len(out_p), limit, replace=False)
        out_p, out_c = out_p[keep], out_c[keep]
    return out_p, out_c.astype(np.uint8)


class Reconstructor:
    """Indlæser MapAnything én gang og genbruger den til alle job."""

    def __init__(self, device: str = "cuda"):
        import torch  # noqa: F401  (tungt; kun på GPU-serveren)
        from mapanything.models import MapAnything

        self.device = device
        self.model = MapAnything.from_pretrained(MODEL_ID).to(device).eval()

    def run(self, images: list[np.ndarray], intrinsics: list[np.ndarray] | None = None, cam2world: list[np.ndarray] | None = None) -> dict:
        """
        Billeder (RGB uint8). Med AR gives kameradata og positioner i meter med.
        Returnerer punkter, farver, kameraernes cam2world og deres positioner i samme verden.
        """
        import torch
        from mapanything.utils.image import preprocess_inputs

        views = []
        for k, img in enumerate(images):
            v = {"img": torch.from_numpy(img)}
            if intrinsics is not None:
                v["intrinsics"] = torch.from_numpy(intrinsics[k]).float()
            if cam2world is not None:
                v["camera_poses"] = torch.from_numpy(cam2world[k]).float()
                v["is_metric_scale"] = torch.tensor([True])
            views.append(v)
        processed = preprocess_inputs(views)
        with torch.no_grad():
            preds = self.model.infer(processed, memory_efficient_inference=True, use_amp=True, amp_dtype="bf16",
                                     apply_mask=True, mask_edges=True, apply_confidence_mask=True, confidence_percentile=20)
        pts, cols, poses = [], [], []
        for p in preds:
            mask = p["mask"][0, ..., 0].bool().cpu().numpy()
            pts.append(p["pts3d"][0].float().cpu().numpy()[mask])
            cols.append(p["img_no_norm"][0].float().cpu().numpy()[mask])
            poses.append(p["camera_poses"][0].float().cpu().numpy())
        colors = np.concatenate(cols)
        if colors.max() <= 1.0:
            colors = colors * 255.0
        return {
            "points": np.concatenate(pts),
            "colors": np.clip(colors, 0, 255).astype(np.uint8),
            "cam2world": np.stack(poses),
        }
