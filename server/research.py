"""Read only the published projections of an explicitly selected local adapter."""

import hashlib
import json
import os
from pathlib import Path
import re
import runpy
import sys
import tempfile

adapter = Path(os.environ["IC_RESEARCH_ADAPTER"]).resolve()
if hashlib.sha256(adapter.read_bytes()).hexdigest() != os.environ["IC_ADAPTER_SHA256"]:
    sys.exit("Reviewed adapter changed. Check its interface before reconnecting.")
mod = runpy.run_path(str(adapter))


def compact(t):
    s = mod["brief"](str(t or ""))
    return re.sub(r"\b[\da-f]{8}-[\da-f-]{25,}|\+?\d[\d -]{8,}\d\b", "…", s)


def take(obj, keys):
    return {
        key: (
            str(obj[key])
            if key == "date" and re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(obj.get(key)))
            else compact(obj.get(key))
        )
        for key in keys
    }


with tempfile.TemporaryDirectory() as tmp:
    query = mod["Lab"](tmp).query
    graph = query(dict(op="graph"))
    labs = []
    for n in graph["nodes"]:
        labs.append(
            dict(
                **take(n, ["id", "label", "detail", "date", "group", "tier", "state"]),
                lane=graph["lanes"][n["lane"]]["id"],
            )
        )
    result = dict(
        date=graph["date"],
        nodes=labs,
        edges=[
            [a, b, compact(kind), compact(why)]
            for a, b, kind, why, *_ in graph["edges"]
        ],
    )
    result["reports"] = {}
    for mode in ["insights", "quiet", "tiers", "fixes", "battles"]:
        result["reports"][mode] = [
            dict(
                **take(r, ["title", "detail", "kind"]),
                nodes=list(map(compact, r["nodes"])),
            )
            for r in query(dict(op=mode))["rows"]
        ]
    rev = query(dict(op="reverse"))
    result["cloud"] = dict(
        at=rev["at"],
        nodes=[
            take(r, ["id", "label", "tag", "detail", "missing", "event"])
            for r in rev["nodes"]
        ],
        edges=[take(e, ["src", "dst", "type", "reason"]) for e in rev["edges"]],
    )
    path = mod["REVERSE"].parent / "wayz.json"
    specs = json.loads(path.read_text())
    result["flow"] = [
        dict(**take(n, ["id", "title"]), arrivals=n["arrivals"], open=n["open"])
        for n in specs["requirements"]
    ]
    result["stations"] = {
        k: dict(state=n["state"], events=n["events"])
        for k, n in specs["stations"].items()
    }
    reports = adapter.parents[1] / "docs/flow"
    file = max(reports.glob("verification-*.json"), key=lambda p: p.stat().st_mtime)
    verified = json.loads(file.read_text())
    result["checks"] = {
        k: verified[k]
        for k in ["version", "total", "open", "ready", "nodeChecks", "map", "runs"]
    }
    result["checks"]["file"] = file.name
    # No transcripts, session identifiers, point buffers, device paths or credentials.
    print(json.dumps(result, ensure_ascii=False, separators=(",", ":")))
