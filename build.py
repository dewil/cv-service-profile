"""Reproduce the empty, standalone CV Service Profile editor offline."""
import base64
import hashlib
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
VERSION = "1.1.1"
RELEASE_SHA256 = "fdfbaef4caa81c7378cf944fc0c51def690bfe5211e525f21e762b1c54c892de"


def build():
    css = (SRC / "editor.css").read_text(encoding="utf-8")
    for font in sorted((SRC / "fonts").glob("*.woff2")):
        data = base64.b64encode(font.read_bytes()).decode("ascii")
        css = css.replace("fonts/" + font.name, "data:font/woff2;base64," + data)
    page = (SRC / "page.tmpl").read_text(encoding="utf-8")
    js = (SRC / "editor.js").read_text(encoding="utf-8")
    page = page.replace("@@CSS@@", css).replace("@@JS@@", js)
    seed = re.search(r'<script [^>]+id="data"[^>]*>(.*?)</script>', page, re.S)
    if not seed or json.loads(seed[1]) != {'owner': '', 'position': '', 'contacts': '', 'about': '', 'education': '', 'views': [], 'rows': []}:
        raise ValueError("Expected an empty profile")
    return page.encode("utf-8")


if __name__ == "__main__":
    data = build()
    digest = hashlib.sha256(data).hexdigest()
    if sys.argv[1:] == ["--check"]:
        if digest != RELEASE_SHA256:
            raise SystemExit("Release checksum mismatch")
    elif not sys.argv[1:]:
        dest = ROOT / "dist" / f"cv-service-profile-{VERSION}.html"
        dest.parent.mkdir(exist_ok=True)
        dest.write_bytes(data)
    else:
        raise SystemExit("Usage: python3 build.py [--check]")
    print(digest)
