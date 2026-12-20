"""3D-model som farvet punktsky i GLB (glTF), som 3D-scanningernes viser allerede kan vise (scene kind: model)."""
from __future__ import annotations

import numpy as np


def to_gltf_axes(points: np.ndarray, up: np.ndarray) -> np.ndarray:
    """Drejer punkterne, så "op" bliver +y (glTF), og flytter gulvets midte til origo."""
    from .floorplan import rotation_to_z

    p = points @ rotation_to_z(up).T  # op = +z
    p = p[:, [0, 2, 1]] * np.array([1.0, 1.0, -1.0])  # (x, z, -y): op = +y, højrehåndet
    floor = np.percentile(p[:, 1], 2)
    center = np.median(p[:, [0, 2]], axis=0)
    return p - np.array([center[0], floor, center[1]])


def export_glb(points: np.ndarray, colors: np.ndarray) -> bytes:
    import trimesh

    rgba = np.c_[colors, np.full(len(colors), 255, np.uint8)]
    cloud = trimesh.PointCloud(vertices=points.astype(np.float32), colors=rgba)
    return trimesh.Scene(cloud).export(file_type="glb")
