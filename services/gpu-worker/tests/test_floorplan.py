import math

import numpy as np
import pytest

from worker.floorplan import PlanInput, build_plan, dominant_angle, rotation_to_z



def wall_points(x1, y1, x2, y2, gaps=(), height=2.5, density=900, rng=None):
    """Punkter på en lodret væg fra (x1,y1) til (x2,y2); gaps er (fra, til) langs væggen i meter."""
    RNG = rng or np.random.default_rng(1)
    length = math.hypot(x2 - x1, y2 - y1)
    n = int(length * height * density)
    t = RNG.uniform(0, length, n)
    z = RNG.uniform(0, height, n)
    keep = np.ones(n, bool)
    for a, b in gaps:
        keep &= ~((t > a) & (t < b) & (z < 2.05))
    t, z = t[keep], z[keep]
    ux, uy = (x2 - x1) / length, (y2 - y1) / length
    noise = RNG.normal(0, 0.01, (len(t), 2))
    return np.c_[x1 + ux * t + noise[:, 0], y1 + uy * t + noise[:, 1], z]


def apartment(theta_deg=17.0, seed=7):
    """To rum (4x3 m og 3x3 m) med en dør på 0,9 m i væggen imellem; y er op (som WebXR)."""
    RNG = np.random.default_rng(seed)
    pts = [
        wall_points(0, 0, 7, 0, rng=RNG), wall_points(7, 0, 7, 3, rng=RNG), wall_points(7, 3, 0, 3, rng=RNG), wall_points(0, 3, 0, 0, rng=RNG),
        wall_points(4, 0, 4, 3, gaps=[(1.0, 1.9)], rng=RNG),
    ]
    floor = np.c_[RNG.uniform(0.05, 6.95, 40000), RNG.uniform(0.05, 2.95, 40000), RNG.normal(0, 0.005, 40000)]
    ceiling = np.c_[RNG.uniform(0, 7, 20000), RNG.uniform(0, 3, 20000), np.full(20000, 2.5)]
    sofa = np.c_[RNG.uniform(0.5, 2.5, 5000), RNG.uniform(0.3, 1.2, 5000), RNG.uniform(0, 0.8, 5000)]
    xyz = np.vstack(pts + [floor, ceiling, sofa])
    # kamera: rundt i rum A, gennem døren (4, 1.45) ved t=30 s, rundt i rum B
    tA = np.linspace(0, 1, 60)
    a = np.c_[1 + 2 * np.cos(tA * 2 * math.pi) * 0.5 + 1, 1.5 + np.sin(tA * 2 * math.pi) * 0.7]
    door = np.c_[np.linspace(3.2, 4.8, 10), np.full(10, 1.45)]
    tB = np.linspace(0, 1, 50)
    b = np.c_[5.5 + np.cos(tB * 2 * math.pi) * 0.7, 1.5 + np.sin(tB * 2 * math.pi) * 0.7]
    cam2 = np.vstack([a, door, b])
    times = np.arange(len(cam2)) * 500.0
    mark = float(times[60 + 5])  # midt i døren
    cam = np.c_[cam2, np.full(len(cam2), 1.4)]
    # drej om lodret akse og skift til y-op
    th = math.radians(theta_deg)
    rz = np.array([[math.cos(th), -math.sin(th), 0], [math.sin(th), math.cos(th), 0], [0, 0, 1]])
    to_yup = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)
    xyz = xyz @ rz.T @ to_yup.T
    cam = cam @ rz.T @ to_yup.T
    return xyz, cam, times, mark


def test_to_rum_og_en_dor():
    xyz, cam, times, mark = apartment()
    plan = build_plan(PlanInput(points=xyz, up=np.array([0, 1.0, 0]), cam_positions=cam, cam_times=times, room_marks=[mark]))
    areas = sorted(r["areaM2"] for r in plan["rooms"])
    assert len(areas) == 2
    assert areas[0] == pytest.approx(9.0, rel=0.2)
    assert areas[1] == pytest.approx(12.0, rel=0.2)
    assert len(plan["doors"]) == 1
    assert plan["doors"][0]["widthM"] == pytest.approx(0.9, abs=0.15)
    assert plan["scaleSource"] == "ar"
    assert plan["ceilingHeightM"] == pytest.approx(2.5, abs=0.15)
    # retvinklet: alle vægge er vandrette eller lodrette efter drejningen
    assert len(plan["walls"]) >= 5
    for x1, y1, x2, y2 in plan["walls"]:
        assert abs(x1 - x2) < 0.01 or abs(y1 - y2) < 0.01


def test_kendt_dormaal_retter_malestokken():
    xyz, cam, times, mark = apartment(theta_deg=0)
    base = build_plan(PlanInput(points=xyz, up=np.array([0, 1.0, 0]), cam_positions=cam, cam_times=times, room_marks=[mark], method="video"))
    scaled = build_plan(PlanInput(points=xyz, up=np.array([0, 1.0, 0]), cam_positions=cam, cam_times=times, room_marks=[mark],
                                  method="video", known_measure_m=0.8, known_measure_label="Døren til køkkenet"))
    assert base["scaleSource"] == "model"
    assert scaled["scaleSource"] == "known-measure"
    assert scaled["doors"][0]["widthM"] == pytest.approx(0.8, abs=0.02)
    assert sum(r["areaM2"] for r in scaled["rooms"]) < sum(r["areaM2"] for r in base["rooms"])


def test_kendt_maal_uden_dor_bruges_ikke():
    xyz, cam, times, mark = apartment(theta_deg=0)
    plan = build_plan(PlanInput(points=xyz, up=np.array([0, 1.0, 0]), cam_positions=cam, cam_times=times, room_marks=[mark],
                                method="video", known_measure_m=2.4, known_measure_label="Loftshøjde"))
    assert plan["scaleSource"] == "model"


def test_uden_rum_maerker_findes_rummene_alligevel():
    xyz, cam, times, _ = apartment(theta_deg=30)
    plan = build_plan(PlanInput(points=xyz, up=np.array([0, 1.0, 0]), cam_positions=cam, cam_times=times))
    assert len(plan["rooms"]) >= 1
    assert plan["doors"] == []


def test_for_faa_punkter():
    with pytest.raises(ValueError):
        build_plan(PlanInput(points=np.zeros((10, 3)), up=np.array([0, 0, 1.0]), cam_positions=np.zeros((0, 3)), cam_times=np.zeros(0)))


def test_rotation_to_z():
    for up in ([0, 1, 0], [0, 0, 1], [0, 0, -1], [1, 1, 0]):
        u = np.array(up, float) / np.linalg.norm(up)
        assert rotation_to_z(u) @ u == pytest.approx([0, 0, 1], abs=1e-9)


def test_dominant_angle():
    pts = np.vstack([wall_points(0, 0, 6, 0), wall_points(6, 0, 6, 4), wall_points(6, 4, 0, 4), wall_points(0, 4, 0, 0)])[:, :2]
    th = math.radians(20)
    rot = np.array([[math.cos(th), -math.sin(th)], [math.sin(th), math.cos(th)]])
    assert math.degrees(dominant_angle(pts @ rot.T)) == pytest.approx(20.0, abs=1)
