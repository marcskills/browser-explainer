#!/usr/bin/env python3
"""Make one self-contained HTML file from an explainer source page.

    python3 build.py page.src.html                # writes page.html, prints its path and file:// link
    python3 build.py page.src.html -o out.html --open

It inlines every local stylesheet (<link rel="stylesheet" href="...">), local script
(<script src="...">) and local image (<img src="...">), and turns each url(...) in a
stylesheet (the fonts) into a data URI. A local path is looked up next to the source page
first, then in this skill's template/ folder, so a page can say href="explainer.css"
from anywhere. Remote URLs (https://...) stay as they are. Standard library only.
"""

from __future__ import annotations

import argparse
import base64
import mimetypes
import re
import os
import subprocess
import sys
import webbrowser
from html.parser import HTMLParser
from pathlib import Path

TEMPLATE = Path(__file__).resolve().parent.parent / "template"
MIME = {".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".svg": "image/svg+xml",
        ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp"}


def is_local(ref: str) -> bool:
    return not re.match(r"^(?:[a-z][a-z0-9+.-]*:|//|#)", ref, re.I)


def find(ref: str, base: Path) -> Path | None:
    ref = ref.split("?")[0].split("#")[0]
    for root in (base, TEMPLATE):
        p = (root / ref).resolve()
        if p.is_file():
            return p
    return None


def data_uri(path: Path) -> str:
    mime = MIME.get(path.suffix.lower()) or mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    return f"data:{mime};base64,{base64.b64encode(path.read_bytes()).decode()}"


def inline_css(path: Path) -> str:
    text = path.read_text(encoding="utf-8")

    def url(m: re.Match) -> str:
        ref = m.group(2)
        if not is_local(ref) or ref.startswith("data:"):
            return m.group(0)
        p = find(ref, path.parent)
        if p is None:
            warn(f"{path.name}: url({ref}) not found, kept as is")
            return m.group(0)
        return f"url({data_uri(p)})"

    return re.sub(r"url\((['\"]?)([^)'\"]+)\1\)", url, text)


def warn(msg: str) -> None:
    print(f"build.py: {msg}", file=sys.stderr)


def build(src: Path, html: str | None = None) -> str:
    """Return the built page. html: the source text, when it is not the text of src (serve.py)."""
    if html is None:
        html = src.read_text(encoding="utf-8")
    base = src.parent

    def link(m: re.Match) -> str:
        tag = m.group(0)
        if not re.search(r"rel=[\"']?stylesheet", tag, re.I):
            return tag
        href = re.search(r"href=[\"']([^\"']+)[\"']", tag)
        if not href or not is_local(href.group(1)):
            return tag
        p = find(href.group(1), base)
        if p is None:
            warn(f"stylesheet {href.group(1)} not found, kept as a link")
            return tag
        return f"<style>/* {p.name} */\n{inline_css(p)}\n</style>"

    def script(m: re.Match) -> str:
        attrs, ref = m.group(1), m.group(2)
        if not is_local(ref):
            return m.group(0)
        p = find(ref, base)
        if p is None:
            warn(f"script {ref} not found, kept as a link")
            return m.group(0)
        attrs = re.sub(r"\s*src=[\"'][^\"']+[\"']", "", attrs)
        code = p.read_text(encoding="utf-8").replace("</script", "<\\/script")
        return f"<script{attrs}>/* {p.name} */\n{code}\n</script>"

    def img(m: re.Match) -> str:
        ref = m.group(2)
        if not is_local(ref) or ref.startswith("data:"):
            return m.group(0)
        p = find(ref, base)
        if p is None:
            warn(f"image {ref} not found, kept as a link")
            return m.group(0)
        return f"{m.group(1)}{data_uri(p)}{m.group(3)}"

    def process(part: str) -> str:
        part = re.sub(r"<link\b[^>]*>", link, part, flags=re.I)
        part = re.sub(r"<script\b([^>]*?\ssrc=[\"']([^\"']+)[\"'][^>]*)>\s*</script>", script, part, flags=re.I)
        return re.sub(r"(<img\b[^>]*?\ssrc=[\"'])([^\"']+)([\"'])", img, part, flags=re.I)

    # HTML comments stay as written: a commented-out <link> is not inlined
    parts = re.split(r"(<!--.*?-->)", html, flags=re.S)
    return "".join(p if p.startswith("<!--") else process(p) for p in parts)


# The STE linter of the asd-ste100 skill: next to this skill, or where STE_LINT points.
STE_LINT = Path(os.environ.get("STE_LINT") or
                Path(__file__).resolve().parents[2] / "asd-ste100" / "scripts" / "ste-lint.py")
BLOCKS = {"p", "li", "dt", "dd", "h1", "h2", "h3", "h4", "figcaption", "blockquote", "div", "td", "th", "summary", "tr", "section"}
SKIP = {"script", "style", "pre", "svg", "nav", "head", "kbd", "samp"}   # inline <code> stays: it is a word of the sentence


class _Text(HTMLParser):
    """The prose a reader sees: no code, no diagrams, no scripts. One block per line."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.out: list[str] = []
        self.skip = 0

    def handle_starttag(self, tag, attrs):
        if tag in SKIP:
            self.skip += 1
        elif tag in BLOCKS or tag == "br":
            self.out.append("\n")

    def handle_endtag(self, tag):
        if tag in SKIP:
            self.skip = max(0, self.skip - 1)
        elif tag in BLOCKS:
            self.out.append("\n")

    def handle_data(self, data):
        if not self.skip:
            self.out.append(data)


# Reader comments (<aside class="comment">, from serve.py) are notes for an agent, not page text: the linter skips them.
COMMENT = re.compile(r"<aside\b[^>]*\bclass=[\"'][^\"']*\bcomment\b[^\"']*[\"'][^>]*>.*?</aside\s*>", re.S | re.I)
# The source list of an answer (serve.py "Ask" with web research): page titles are names, not page text.
SOURCES = re.compile(r"<ol\b[^>]*\bclass=[\"'][^\"']*\banswer-sources\b[^\"']*[\"'][^>]*>.*?</ol\s*>", re.S | re.I)


def prose(html: str) -> str:
    p = _Text()
    p.feed(SOURCES.sub("", COMMENT.sub("", html)))
    lines = (re.sub(r"\s+", " ", line).strip() for line in "".join(p.out).split("\n"))
    return "\n\n".join(line for line in lines if line)


def lint(src: Path) -> int:
    return lint_text(prose(src.read_text(encoding="utf-8")))


def lint_text(text: str, quiet: bool = False) -> int | tuple[int, str]:
    """Run the STE linter on prose. quiet: return (exit code, findings) and print nothing."""
    if not STE_LINT.is_file():
        if quiet:
            return 0, ""
        warn(f"no STE linter at {STE_LINT}: lint skipped")
        return 0
    done = subprocess.run([sys.executable, str(STE_LINT)], input=text, text=True, capture_output=True)
    if quiet:
        return done.returncode, done.stdout
    print(done.stdout or "STE lint: no findings", end="" if done.stdout else "\n")
    if done.stderr:
        print(done.stderr, file=sys.stderr, end="")
    return done.returncode


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("src", type=Path)
    ap.add_argument("-o", "--out", type=Path, help="default: <name>.html for <name>.src.html")
    ap.add_argument("--open", action="store_true", help="open the result in the default browser")
    ap.add_argument("--lint", action="store_true", help="run the asd-ste100 linter on the page's visible prose")
    ap.add_argument("--text", action="store_true", help="print the page's visible prose and stop")
    a = ap.parse_args()
    src = a.src.resolve()
    if a.text:
        print(prose(src.read_text(encoding="utf-8")))
        return 0
    if a.out:
        out = a.out
    elif src.name.endswith(".src.html"):
        out = src.with_name(src.name[: -len(".src.html")] + ".html")
    else:
        ap.error("name the source <name>.src.html, or give -o")
    out.write_text(build(src), encoding="utf-8")
    out = out.resolve()
    print(out)
    status = lint(src) if a.lint else 0
    if a.open:
        webbrowser.open(out.as_uri())
    print(out.as_uri())          # the last line: the link that opens the page in a browser
    return status


if __name__ == "__main__":
    raise SystemExit(main())
