#!/usr/bin/env python3
"""Validate HW Fix Gallery JSON schemas, cross-references, and photo paths."""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
BRANDS = os.path.join(DATA, "brands")

ISSUE_IDS_REQUIRED = {
    "no-backlight", "no-display", "not-charging", "dead-short", "touch",
    "audio-mic", "network", "camera", "wifi-bt",
}
COMPAT_TYPES = {"lcd", "battery", "charging", "ic"}
COMP_KINDS = {"capacitor", "diode", "coil", "resistor", "filter", "ic"}


def load(path):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def main():
    problems = []
    index = load(os.path.join(DATA, "index.json"))
    issues = load(os.path.join(DATA, "issues.json"))
    compat = load(os.path.join(DATA, "compat.json"))
    components = load(os.path.join(DATA, "components.json"))
    search = load(os.path.join(DATA, "search.json"))

    issue_ids = {it["id"] for it in issues.get("issues") or []}
    missing_issues = ISSUE_IDS_REQUIRED - issue_ids
    if missing_issues:
        problems.append("issues.json missing: " + ", ".join(sorted(missing_issues)))

    type_ids = {t["id"] for t in compat.get("types") or []}
    if type_ids != COMPAT_TYPES:
        problems.append("compat types mismatch: " + ", ".join(sorted(type_ids)))

    kind_ids = {k["id"] for k in components.get("kinds") or []}
    if kind_ids != COMP_KINDS:
        problems.append("component kinds mismatch: " + ", ".join(sorted(kind_ids)))

    models = {}
    solutions = {}
    listed = {b["id"] for b in index.get("brands") or []}
    for bid in sorted(listed):
        path = os.path.join(BRANDS, bid + ".json")
        if not os.path.isfile(path):
            problems.append(f"missing data/brands/{bid}.json")
            continue
        brand = load(path)
        if brand.get("brand", {}).get("id") != bid:
            problems.append(f"{bid}: brand.id mismatch")
        meta = next(b for b in index["brands"] if b["id"] == bid)
        n = len(brand["brand"].get("models") or [])
        if meta.get("models") != n:
            problems.append(f"{bid}: index models {meta.get('models')} != {n}")
        for m in brand["brand"].get("models") or []:
            key = bid + "/" + m["id"]
            models[key] = m
            for field in ("id", "name", "codes"):
                if field not in m:
                    problems.append(f"{key}: missing {field}")
            for iid in m.get("issues") or []:
                if iid not in issue_ids:
                    problems.append(f"{key}: unknown issue {iid}")
        for s in brand.get("solutions") or []:
            sid = s.get("id")
            if not sid:
                problems.append(f"{bid}: solution missing id")
                continue
            if sid in solutions:
                problems.append(f"duplicate solution {sid}")
            solutions[sid] = s
            if s.get("issue") not in issue_ids:
                problems.append(f"{sid}: unknown issue {s.get('issue')}")
            if "verified" not in s:
                problems.append(f"{sid}: missing verified")
            if not s.get("steps"):
                problems.append(f"{sid}: missing steps")
            video = s.get("video") or {}
            photos = s.get("photos") or []
            if not photos and not video.get("src"):
                problems.append(f"{sid}: needs photos or a video")
            if video:
                for key in ("src", "poster"):
                    path_v = video.get(key) or ""
                    if not path_v or not os.path.isfile(os.path.join(ROOT, path_v)):
                        problems.append(f"{sid}: missing video.{key} {path_v}")
            for photo in photos:
                src = photo.get("src") or ""
                if not src or not os.path.isfile(os.path.join(ROOT, src)):
                    problems.append(f"{sid}: missing photo {src}")
            for m in s.get("models") or []:
                if m.get("b") + "/" + m.get("m") not in models and True:
                    # models dict filled in this loop after models; check brand file
                    pass
            if index.get("solutions", {}).get(sid) != bid:
                problems.append(f"{sid}: index.solutions brand mismatch")

    for fn in sorted(os.listdir(BRANDS)):
        if fn.endswith(".json") and fn[:-5] not in listed:
            problems.append(f"data/brands/{fn} is not listed in index.json")

    for g in compat.get("groups") or []:
        if g.get("type") not in COMPAT_TYPES:
            problems.append(f"compat {g.get('id')}: bad type")
        for m in g.get("models") or []:
            key = m.get("b", "") + "/" + m.get("m", "")
            if key not in models:
                problems.append(f"compat {g.get('id')}: unknown model {key}")

    comp_ids = set()
    for c in components.get("components") or []:
        cid = c.get("id")
        comp_ids.add(cid)
        if c.get("kind") not in COMP_KINDS:
            problems.append(f"component {cid}: bad kind")
        for iid in c.get("symptoms") or []:
            if iid not in issue_ids:
                problems.append(f"component {cid}: unknown symptom {iid}")
        for m in (c.get("models") or []) + (c.get("donors") or []):
            key = m.get("b", "") + "/" + m.get("m", "")
            if key not in models:
                problems.append(f"component {cid}: unknown model {key}")

    for s in solutions.values():
        for cid in s.get("components") or []:
            if cid not in comp_ids:
                problems.append(f"{s['id']}: unknown component {cid}")
        for m in s.get("models") or []:
            key = m.get("b", "") + "/" + m.get("m", "")
            if key not in models:
                problems.append(f"{s['id']}: unknown model {key}")
        for mid in models:
            pass
        brand_models = models
        for key, m in brand_models.items():
            if s["id"] in (m.get("solutions") or []) and key not in [
                x.get("b", "") + "/" + x.get("m", "") for x in s.get("models") or []
            ]:
                problems.append(f"{s['id']}: listed on {key} but solution.models omits it")

    search_ids = {(it.get("t"), it.get("id")) for it in search.get("items") or []}
    for key in models:
        if ("model", key) not in search_ids:
            problems.append(f"search.json missing model {key}")
    for iid in issue_ids:
        if ("issue", iid) not in search_ids:
            problems.append(f"search.json missing issue {iid}")
    for g in compat.get("groups") or []:
        if ("compat", g["id"]) not in search_ids:
            problems.append(f"search.json missing compat {g['id']}")
    for cid in comp_ids:
        if ("component", cid) not in search_ids:
            problems.append(f"search.json missing component {cid}")
    for sid, s in solutions.items():
        if s.get("video") and ("solution", sid) not in search_ids:
            problems.append(f"search.json missing video solution {sid}")
    for v in index.get("videos") or []:
        if v.get("id") not in solutions:
            problems.append(f"index.videos unknown solution {v.get('id')}")
        for key in ("poster",):
            p = v.get(key) or ""
            if p and not os.path.isfile(os.path.join(ROOT, p)):
                problems.append(f"index.videos missing {key} {p}")

    print(f"models: {len(models)}")
    print(f"solutions: {len(solutions)}")
    print(f"issues: {len(issue_ids)}")
    print(f"compat groups: {len(compat.get('groups') or [])}")
    print(f"components: {len(comp_ids)}")
    print(f"problems: {len(problems)}")
    for line in problems:
        print("  " + line)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
