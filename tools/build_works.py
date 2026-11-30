#!/usr/bin/env python3
"""Read the works tree and write js/works.js, the data the grid is built from.

    python3 tools/build_works.py

The tree, one folder per project:

    works/<category>/<subcategory>/<client>/
        project.json
        thumbnail/
            <client>-<type>.<ext>         the main image
            <client>-<type>-thumb.<ext>   the card

  category     branding, web or social — the filter the work shows under
  subcategory  what kind of work it is: logos, brochures-and-print,
               signage-and-wall-art, homepage, subpages, landing-pages,
               apps, other, social-media…
  client       the client's name, in lower case with dashes

project.json:

    {"type": "Homepage", "client": "Casey Margenau", "page": "casey-margenau.html", "order": 4}

  type    the card's title: what the work is
  client  the card's subtitle: whose it is
  page    the project's page in the individual-portfolio site (or a full URL)
  order   its place within its category, lowest first

Every image is written with ?v= and the first characters of its content
hash, so a changed image is fetched afresh rather than served from a
browser's cache; index.html's link to works.js is versioned the same way.
"""
import hashlib
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORKS = os.path.join(ROOT, "works")
PAGES = "https://imageworksc.github.io/individual-portfolio/"
CATEGORIES = ("web", "branding", "social")
IMAGE = re.compile(r"\.(jpe?g|png|webp|gif|svg|avif|mp4|webm)$", re.I)


def version(path):
    with open(path, "rb") as f:
        return hashlib.sha1(f.read()).hexdigest()[:8]


def url(path):
    rel = os.path.relpath(path, ROOT).replace(os.sep, "/")
    return f"{rel}?v={version(path)}"


def main():
    works, problems = [], []
    for cat in sorted(os.listdir(WORKS)):
        if cat.startswith(".") or not os.path.isdir(os.path.join(WORKS, cat)):
            continue
        if cat not in CATEGORIES:
            problems.append(f"works/{cat}: not a category ({', '.join(CATEGORIES)})")
            continue
        for sub in sorted(os.listdir(os.path.join(WORKS, cat))):
            subdir = os.path.join(WORKS, cat, sub)
            if sub.startswith(".") or not os.path.isdir(subdir):
                continue
            for client in sorted(os.listdir(subdir)):
                d = os.path.join(subdir, client)
                if client.startswith(".") or not os.path.isdir(d):
                    continue
                where = f"works/{cat}/{sub}/{client}"
                try:
                    with open(os.path.join(d, "project.json"), encoding="utf-8") as f:
                        meta = json.load(f)
                except (OSError, ValueError) as e:
                    problems.append(f"{where}: project.json — {e}")
                    continue
                tdir = os.path.join(d, "thumbnail")
                files = sorted(f for f in os.listdir(tdir) if IMAGE.search(f)) if os.path.isdir(tdir) else []
                thumbs = [f for f in files if re.search(r"-thumb\.[^.]+$", f)]
                mains = [f for f in files if f not in thumbs]
                if not thumbs:
                    problems.append(f"{where}: no <name>-thumb image in thumbnail/")
                    continue
                missing = [k for k in ("type", "client", "page") if not meta.get(k)]
                if missing:
                    problems.append(f"{where}: project.json lacks {', '.join(missing)}")
                    continue
                page = meta["page"]
                works.append({
                    "category": cat,
                    "subcategory": sub,
                    "type": meta["type"],
                    "client": meta["client"],
                    "url": page if re.match(r"https?://", page) else PAGES + page,
                    "thumb": url(os.path.join(tdir, thumbs[0])),
                    "image": url(os.path.join(tdir, mains[0])) if mains else None,
                    "order": meta.get("order", 999),
                })
    for p in problems:
        print("skipped", p, file=sys.stderr)

    works.sort(key=lambda w: (CATEGORIES.index(w["category"]), w["order"], w["client"]))
    body = json.dumps(works, ensure_ascii=False, indent=2)
    js = ("/* Written by tools/build_works.py from the works/ tree — run it again\n"
          "   rather than editing this file. */\n"
          f"window.IWC_WORKS = {body};\n")
    out = os.path.join(ROOT, "js", "works.js")
    with open(out, "w", encoding="utf-8") as f:
        f.write(js)

    index = os.path.join(ROOT, "index.html")
    with open(index, encoding="utf-8") as f:
        html = f.read()
    html2 = re.sub(r'js/works\.js(\?v=[0-9a-f]+)?"', f'js/works.js?v={version(out)}"', html)
    if html2 != html:
        with open(index, "w", encoding="utf-8") as f:
            f.write(html2)

    counts = {c: sum(w["category"] == c for w in works) for c in CATEGORIES}
    print(f"js/works.js: {len(works)} works — " + ", ".join(f"{c} {n}" for c, n in counts.items()))
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
