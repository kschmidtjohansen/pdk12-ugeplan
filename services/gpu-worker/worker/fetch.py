"""Henter en optagelse fra de signerede links og samler filer, der er delt i dele (navn.p0000 …)."""
from __future__ import annotations

import json
import os
import re
from collections import defaultdict
from typing import Callable

PART = re.compile(r"^(?P<name>.+)\.p(?P<n>\d{4})$")
SAFE = re.compile(r"^[A-Za-z0-9._-]+(/[A-Za-z0-9._-]+)*$")


def plan_downloads(files: list[dict]) -> tuple[dict, dict[str, list[tuple[int, str]]]]:
    """
    Deler jobbets filer op i manifestet og de egentlige filer (med deres dele i rækkefølge).
    Stier, der kunne pege ud af arbejdsmappen, afvises.
    """
    manifest_url = None
    parts: dict[str, list[tuple[int, str]]] = defaultdict(list)
    for f in files:
        path, url = str(f.get("path", "")), str(f.get("url", ""))
        if not SAFE.match(path) or ".." in path:
            raise ValueError(f"Ugyldig sti: {path!r}")
        if path == "manifest.json":
            manifest_url = url
            continue
        m = PART.match(path)
        if m:
            parts[m["name"]].append((int(m["n"]), url))
        else:
            parts[path].append((0, url))
    if not manifest_url:
        raise ValueError("Manifestet mangler")
    for v in parts.values():
        v.sort()
    return {"url": manifest_url}, parts


def download_all(files: list[dict], dest: str, get: Callable[[str], bytes], allowed_prefix: str) -> dict:
    """Henter alt til `dest` og returnerer manifestet. `get` henter én adresse (kan erstattes i tests)."""
    head, parts = plan_downloads(files)
    for _, url_list in parts.items():
        for _, url in url_list:
            if allowed_prefix and not url.startswith(allowed_prefix):
                raise ValueError("Optagelsen ligger et sted, serveren ikke må hente fra.")
    if allowed_prefix and not head["url"].startswith(allowed_prefix):
        raise ValueError("Optagelsen ligger et sted, serveren ikke må hente fra.")
    manifest = json.loads(get(head["url"]))
    expected = {f["name"]: int(f["size"]) for f in manifest.get("files", [])}
    for name, url_list in parts.items():
        target = os.path.join(dest, name)
        os.makedirs(os.path.dirname(target), exist_ok=True)
        with open(target, "wb") as out:
            for _, url in url_list:
                out.write(get(url))
        if name in expected and os.path.getsize(target) != expected[name]:
            raise ValueError(f"{name} er ufuldstændig ({os.path.getsize(target)} af {expected[name]} bytes)")
    missing = set(expected) - set(parts)
    if missing:
        raise ValueError(f"Mangler {len(missing)} filer fra optagelsen")
    return manifest
