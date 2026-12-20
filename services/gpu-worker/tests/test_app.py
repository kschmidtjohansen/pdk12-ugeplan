import importlib

import pytest
from fastapi.testclient import TestClient

CID = "00000000-0000-4000-8000-000000000002"


@pytest.fixture()
def client(monkeypatch):
    monkeypatch.setenv("WORKER_TOKEN", "hemmelig")
    monkeypatch.setenv("SUPABASE_URL", "https://x.supabase.co")
    monkeypatch.setenv("START_JOB_LOOP", "0")
    monkeypatch.setenv("EGOBLUR_FACE_MODEL", "/models/egoblur/ego_blur_face.jit")
    import worker.app as app_module
    app_module = importlib.reload(app_module)
    return TestClient(app_module.app), app_module


def job(**kw):
    base = {"id": CID, "mode": "ar", "purpose": "both", "steps": ["blur", "plan", "model"],
            "files": [{"path": "manifest.json", "url": "https://x.supabase.co/storage/v1/object/sign/a"}],
            "callback": "https://x.supabase.co/functions/v1/p360-capture"}
    base.update(kw)
    return base


def test_health_uden_nogle(client):
    c, _ = client
    r = c.get("/health")
    assert r.status_code == 200 and r.json()["ok"] is True
    assert "hemmelig" not in r.text


def test_kraever_nogle(client):
    c, _ = client
    assert c.post("/jobs", json=job()).status_code == 401
    assert c.post("/jobs", json=job(), headers={"Authorization": "Bearer forkert"}).status_code == 401


def test_tager_imod_job(client):
    c, m = client
    r = c.post("/jobs", json=job(), headers={"Authorization": "Bearer hemmelig"})
    assert r.status_code == 202 and r.json() == {"jobId": CID}
    assert m.jobs.qsize() == 1


def test_afviser_fremmed_svaradresse_og_manglende_sloering(client):
    c, _ = client
    h = {"Authorization": "Bearer hemmelig"}
    assert c.post("/jobs", json=job(callback="https://evil.example/cb"), headers=h).status_code == 400
    assert c.post("/jobs", json=job(steps=["plan", "blur"]), headers=h).status_code == 400
    assert c.post("/jobs", json=job(id="x"), headers=h).status_code == 400
    assert c.post("/jobs", json=job(mode="lidar"), headers=h).status_code == 422


def test_tale_til_tekst(client):
    c, app_module = client
    seen = {}

    def fake(data, content_type):
        seen.update(data=data, type=content_type)
        return "Fugt bag køkkenskabet."

    app_module._models["speech"] = fake
    h = {"Authorization": "Bearer hemmelig"}
    r = c.post("/transcribe", headers=h, files={"audio": ("note.webm", b"lyd", "audio/webm")})
    assert r.status_code == 200 and r.json()["text"] == "Fugt bag køkkenskabet."
    assert seen == {"data": b"lyd", "type": "audio/webm"}
    assert c.post("/transcribe", files={"audio": ("n.webm", b"x", "audio/webm")}).status_code == 401


def test_tale_lydfil_slettes(monkeypatch):
    import os
    from worker import speech

    class Pipe:
        model = type("M", (), {"config": type("C", (), {"model_type": "whisper"})()})()

        def __call__(self, path, **kw):
            Pipe.path, Pipe.kw = path, kw
            assert os.path.exists(path)
            return {"text": "  hej   med dig "}

    t = speech.Transcriber.__new__(speech.Transcriber)
    t.pipe = Pipe()
    assert t(b"lyd", "audio/mp4;codecs=x") == "Hej med dig."
    assert Pipe.path.endswith(".m4a") and not os.path.exists(Pipe.path)
    assert Pipe.kw["generate_kwargs"]["language"] == "danish"


def test_vektorer(client):
    c, app_module = client
    app_module._models["embed"] = lambda texts, kind: [[0.0] * 384 for _ in texts]
    h = {"Authorization": "Bearer hemmelig"}
    r = c.post("/embed", headers=h, json={"texts": ["vand i kælder"], "kind": "query"})
    assert r.status_code == 200 and r.json()["dim"] == 384 and len(r.json()["vectors"]) == 1
    assert c.post("/embed", headers=h, json={"texts": [], "kind": "query"}).status_code == 422
    assert c.post("/embed", headers=h, json={"texts": ["x"], "kind": "andet"}).status_code == 422


def test_afviser_uden_ansigtssloring(client, monkeypatch):
    _, app_module = client
    monkeypatch.delenv("EGOBLUR_FACE_MODEL")
    importlib.reload(app_module)
    c = TestClient(app_module.app)
    r = c.post("/jobs", json=job(), headers={"Authorization": "Bearer hemmelig"})
    assert r.status_code == 503 and r.json()["detail"] == "face_blur_missing"


def test_videogeometri_vaelges_med_miljoe(client, monkeypatch):
    c, app_module = client
    assert c.get("/health").json()["videoGeometry"] == "mapanything"
    monkeypatch.setenv("VIDEO_GEOMETRY", "DA3")
    importlib.reload(app_module)
    assert TestClient(app_module.app).get("/health").json()["videoGeometry"] == "da3"
    monkeypatch.setenv("VIDEO_GEOMETRY", "noget-andet")
    importlib.reload(app_module)
    assert TestClient(app_module.app).get("/health").json()["videoGeometry"] == "mapanything"
