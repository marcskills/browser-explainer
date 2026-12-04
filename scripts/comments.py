#!/usr/bin/env python3
"""List and resolve the reader comments of an explainer page.

    python3 comments.py page.src.html                  # the open comments: id, line, heading, quote, note
    python3 comments.py page.src.html --json           # the same as JSON (for an agent)
    python3 comments.py page.src.html --all            # open and resolved comments
    python3 comments.py page.src.html --resolve cmt-3 --reply "Added the IBAN length to Step 2."
    python3 comments.py page.src.html --delete cmt-3

serve.py writes a comment as <aside class="comment" id="cmt-N" data-state="open"> after the
block that holds the selected text. --resolve sets data-state="resolved", adds the reply, and
builds page.html again. Standard library only.
"""

from __future__ import annotations

import argparse
import datetime as dt
import html as H
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build as B  # noqa: E402

ASIDE = re.compile(r"[ \t]*<aside\b([^>]*\bclass=\"[^\"]*\bcomment\b[^\"]*\"[^>]*)>(.*?)</aside\s*>", re.S | re.I)
HEADING = re.compile(r"<(h[23])\b[^>]*>(.*?)</\1\s*>", re.S | re.I)


def attr(attrs: str, name: str) -> str:
    m = re.search(rf'\b{name}="([^"]*)"', attrs)
    return H.unescape(m.group(1)) if m else ""


def inner(body: str, cls: str) -> str:
    m = re.search(rf'<(\w+)\b[^>]*\bclass="{cls}"[^>]*>(.*?)</\1\s*>', body, re.S)
    return H.unescape(re.sub(r"<[^>]+>", "", m.group(2))).strip() if m else ""


def plain(html: str) -> str:
    return re.sub(r"\s+", " ", H.unescape(re.sub(r"<[^>]+>", "", html))).strip()


def read(text: str) -> list[dict]:
    heads = [(m.start(), plain(m.group(2))) for m in HEADING.finditer(text)]
    out = []
    for m in ASIDE.finditer(text):
        a, body = m.group(1), m.group(2)
        before = [h for pos, h in heads if pos < m.start()]
        # the block the comment is about: the source just before the comment (the end of an <li>, or the block before it)
        prev = text[max(0, m.start() - 1500):m.start()]
        out.append({
            "id": attr(a, "id"),
            "state": attr(a, "data-state") or "open",
            "date": attr(a, "data-date"),
            "line": text.count("\n", 0, m.start()) + 1,
            "heading": before[-1] if before else "",
            "quote": inner(body, "comment-quote"),
            "note": inner(body, "comment-note"),
            "reply": inner(body, "comment-reply"),
            "context": plain(prev)[-300:],
        })
    return out


def change(src: Path, cid: str, fn) -> None:
    text = src.read_text(encoding="utf-8")
    for m in ASIDE.finditer(text):
        if attr(m.group(1), "id") == cid:
            new = fn(m)
            if new is None:     # delete: also remove the blank line before it
                start = text.rfind("\n", 0, m.start())
                end = m.end()
                if start >= 0 and text[start - 1:start] == "\n":
                    pass                                   # remove the blank line and the comment
                else:
                    start = m.start()                      # the comment is on its own line: remove that line
                    end += 1 if text[end:end + 1] == "\n" else 0
                text = text[:start] + text[end:]
            else:
                text = text[:m.start()] + new + text[m.end():]
            src.write_text(text, encoding="utf-8")
            out = src.with_name(src.name[: -len(".src.html")] + ".html") if src.name.endswith(".src.html") else None
            if out:
                out.write_text(B.build(src), encoding="utf-8")
            return
    sys.exit(f"comments.py: no comment with id {cid} in {src.name}")


def resolve(m: re.Match, reply: str) -> str:
    whole = m.group(0)
    head_end = whole.index(">") + 1
    head = re.sub(r'\sdata-state="[^"]*"', "", whole[:head_end])
    head = re.sub(r'\sdata-resolved="[^"]*"', "", head)
    head = head[:-1] + f' data-state="resolved" data-resolved="{dt.date.today().isoformat()}">'
    body = re.sub(r'\s*<p class="comment-reply">.*?</p>', "", whole[head_end:], flags=re.S)
    if reply:
        indent = re.match(r"[ \t]*", whole).group(0)
        body = re.sub(r"(\s*)</aside\s*>$", lambda e: f'\n{indent}  <p class="comment-reply">{H.escape(reply)}</p>{e.group(1)}</aside>', body)
    return head + body


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("src", type=Path)
    ap.add_argument("--json", action="store_true", help="print JSON")
    ap.add_argument("--all", action="store_true", help="also list resolved comments")
    ap.add_argument("--resolve", metavar="ID", help="mark this comment resolved and build the page again")
    ap.add_argument("--reply", default="", help="with --resolve: one short line that says what you changed")
    ap.add_argument("--delete", metavar="ID", help="remove this comment from the page source")
    a = ap.parse_args()
    src = a.src.resolve()
    if a.resolve:
        change(src, a.resolve, lambda m: resolve(m, a.reply))
        print(f"comments.py: {a.resolve} resolved")
        return 0
    if a.delete:
        change(src, a.delete, lambda m: None)
        print(f"comments.py: {a.delete} deleted")
        return 0
    items = [c for c in read(src.read_text(encoding="utf-8")) if a.all or c["state"] == "open"]
    if a.json:
        print(json.dumps(items, indent=2, ensure_ascii=False))
        return 0
    if not items:
        print("No open comments." if not a.all else "No comments.")
        return 0
    for c in items:
        print(f'{c["id"]} [{c["state"]}] line {c["line"]}, {c["date"]}, section "{c["heading"]}"')
        print(f'  quote: {c["quote"]}')
        print(f'  note:  {c["note"]}')
        if c["reply"]:
            print(f'  reply: {c["reply"]}')
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
