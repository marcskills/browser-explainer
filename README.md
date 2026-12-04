# Browser explainer

An agent skill that explains a topic as a local HTML page in the style of a LaTeX paper. The page uses Simplified Technical English (ASD-STE100), so a reader who does not know the topic can follow it.

It works with Claude Code, Codex and other agents that read `SKILL.md` skills.

## What you get

- One self-contained HTML file. It opens from a `file://` link, with no server.
- A NeurIPS-like look: Times, numbered sections, booktabs tables, footnotes and citations. A Light / Dark button.
- A table of the special words, with a hover card for each word, and peek cards with small diagrams for hard ideas.
- Steps, figures, tabs and steppers, used only when they help the reader.
- An optional local helper (`scripts/serve.py`) that adds two buttons to the page:
  - **Ask**: select text and ask a question. `claude -p` answers, searches the web when the page does not have the facts, and writes the answer into the page.
  - **Comment**: select text and leave a note. The agent reads the notes later and edits the page.

## Install

Copy this folder into your skills folder:

```
git clone https://github.com/marcskills/browser-explainer ~/.claude/skills/browser-explainer
```

Then ask your agent for "an explainer" or to "explain it in the browser".

## Requirements

- Python 3.
- The [asd-ste100](https://github.com/danyuchn/asd-ste100-skill) skill for the `--lint` check. Put it next to this skill, or set `STE_LINT` to the path of its `ste-lint.py`. Without it, the build skips the lint.
- The `claude` CLI, only for the Ask button.

## Build a page by hand

```
cp template/page.src.html ~/Documents/explainers/demo.src.html
python3 scripts/build.py ~/Documents/explainers/demo.src.html --lint
python3 scripts/serve.py ~/Documents/explainers/demo.src.html   # optional: Ask and Comment
```

## Files

| Path | What it is |
|---|---|
| `SKILL.md` | The instructions for the agent |
| `COMPONENTS.md` | The markup of each component |
| `NODES.md` | How to explain the nodes of a process |
| `template/` | The starter page, the CSS, the JS and the fonts |
| `scripts/build.py` | Builds `page.src.html` into one `page.html`, with an optional STE lint |
| `scripts/serve.py` | The local helper with Ask and Comment |
| `scripts/comments.py` | Lists and resolves reader comments |
| `tests/test_ask.py` | Tests for Ask |

## Fonts

Tinos (SIL Open Font License 1.1) and Latin Modern Roman (GUST Font License). See `template/fonts/README.md`.
