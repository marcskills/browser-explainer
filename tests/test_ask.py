#!/usr/bin/env python3
"""Tests for the Ask feature of serve.py.

    python3 tests/test_ask.py              # fast tests, no claude call
    BE_LIVE=1 python3 tests/test_ask.py    # also one real claude -p call with web research (some minutes)

Bug 1: an answer to text in a table, list or figure must go directly after that whole table, list
or figure, also when the page source changed after the page loaded.
Bug 2: when the page does not have the facts, claude -p must research the web and give the sources.
"""

from __future__ import annotations

import os
import re
import shutil
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

SCRIPTS = Path(__file__).resolve().parent.parent / "scripts"
sys.path.insert(0, str(SCRIPTS))
import build as B  # noqa: E402
import serve as S  # noqa: E402

PAGE = """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Test page</title>
<link rel="stylesheet" href="explainer.css"></head>
<body><main>
  <h2 id="sec-a">The hosts</h2>
  <p>This paragraph comes before the table.</p>

  <h3 id="sec-plugin">Plain MCP server or plugin?</h3>
  <figure class="table" id="tab-plugin">
    <figcaption>A plain MCP server compared with a plugin.</figcaption>
    <div class="scroll">
    <table>
      <thead><tr><th></th><th>Plain MCP server</th><th>Plugin</th></tr></thead>
      <tbody>
        <tr><td>Hosts</td><td>Any MCP host</td><td>Claude Code and Codex only</td></tr>
      </tbody>
    </table>
    </div>
  </figure>
  <p>Each host has its own plugin format. Other agent hosts are Cursor, GitHub Copilot CLI and Devin.</p>

  <ol class="steps">
    <li><p><b>Read.</b> Code reads the e-mail.</p></li>
    <li><p><b>Check.</b> The model compares the IBAN with the vendor list.</p></li>
  </ol>
  <p>This paragraph comes after the list.</p>
</main>
<script src="explainer.js"></script>
</body></html>
"""

ANSWER = {"title": "Which hosts support plugins", "sentences": ["Cursor supports plugins."], "svg": "", "sources": []}


def selection(page: str, text: str) -> dict:
    """What the browser sends: the data-ask and data-ask-sig of the child of <main> that holds the text."""
    marked = S.mark_anchors(page)
    at = marked.index(text)
    m = list(re.finditer(r'data-ask="(\d+)" data-ask-sig="([0-9a-f]+)"', marked[:at]))[-1]
    return {"anchor": m.group(1), "sig": m.group(2), "selected": text, "question": "Which hosts support plugins?"}


class Base(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.src = self.dir / "page.src.html"
        self.src.write_text(PAGE, encoding="utf-8")

    def tearDown(self):
        shutil.rmtree(self.dir, ignore_errors=True)

    def ask(self, data, ans=ANSWER):
        with mock.patch.object(S, "run_claude", return_value=dict(ans)) as run:
            out = S.ask(self.src, data, "sonnet")
        return out, run

    def after(self, text: str, closing: str, aid: str) -> str:
        """The source between the closing tag and the answer. It must be white space only."""
        a = text.index(f'id="{aid}"')
        return text[text.rindex(closing, 0, a) + len(closing):text.rindex("<aside", 0, a)]


class AnswerPlace(Base):
    """Bug 1."""

    def test_table_cell_answer_goes_directly_after_the_table(self):
        out, _ = self.ask(selection(PAGE, "Claude Code and Codex only"))
        text = self.src.read_text(encoding="utf-8")
        self.assertEqual(self.after(text, "</figure>", out["id"]).strip(), "")
        self.assertLess(text.index(f'id="{out["id"]}"'), text.index("<p>Each host has its own"))
        self.assertGreater(text.index(f'id="{out["id"]}"'), text.index('<h3 id="sec-plugin">'))

    def test_list_item_answer_goes_directly_after_the_whole_list(self):
        out, _ = self.ask(selection(PAGE, "The model compares the IBAN"))
        text = self.src.read_text(encoding="utf-8")
        self.assertEqual(self.after(text, "</ol>", out["id"]).strip(), "")
        self.assertNotIn("</aside>\n    </li>", text)

    def test_source_changed_after_page_load(self):
        """The real case: a block above the table went away after the page loaded. The number of the
        table block is now one too high, so the old code put the answer after the <h3>."""
        data = selection(PAGE, "Claude Code and Codex only")
        self.src.write_text(PAGE.replace("  <p>This paragraph comes before the table.</p>\n", ""), encoding="utf-8")
        out, _ = self.ask(data)
        text = self.src.read_text(encoding="utf-8")
        self.assertEqual(self.after(text, "</figure>", out["id"]).strip(), "")

    def test_selected_block_gone_gives_reload_error(self):
        data = selection(PAGE, "Claude Code and Codex only")
        self.src.write_text(PAGE.replace("Claude Code and Codex only", "Claude Code, Codex and Cursor"), encoding="utf-8")
        with self.assertRaises(S.AskError) as e:
            self.ask(data)
        self.assertEqual(e.exception.status, 409)
        self.assertIn("Reload the page", str(e.exception))
        self.assertEqual(self.src.read_text(encoding="utf-8").count("<aside"), 0)

    def test_comment_uses_the_same_place(self):
        data = selection(PAGE, "Claude Code and Codex only")
        data["note"] = "Check Cursor too."
        out = S.comment(self.src, data)
        text = self.src.read_text(encoding="utf-8")
        self.assertEqual(self.after(text, "</figure>", out["id"]).strip(), "")


class Research(Base):
    """Bug 2."""

    def test_claude_gets_the_web_tools_and_must_give_sources(self):
        cmd = S.claude_cmd("claude", "sonnet", research=True)
        self.assertEqual(cmd[cmd.index("--tools") + 1], "WebSearch,WebFetch")
        allowed = cmd[cmd.index("--allowedTools") + 1:cmd.index("--allowedTools") + 3]
        self.assertEqual(allowed, ["WebSearch", "WebFetch"])
        self.assertIn("sources", S.SCHEMA["required"])
        prompt = cmd[cmd.index("--system-prompt") + 1]
        self.assertIn("Never answer \"the page cannot show this\"", prompt)
        self.assertIn("check each item separately", prompt)
        for bad in ("Bash", "Edit", "Write", "Read"):
            self.assertNotIn(bad, cmd[cmd.index("--tools") + 1])

    def test_ask_calls_claude_with_research_on(self):
        _, run = self.ask(selection(PAGE, "Claude Code and Codex only"))
        self.assertTrue(run.call_args.kwargs.get("research", True))

    def test_lint_retry_does_not_search_again_and_keeps_sources(self):
        first = dict(ANSWER, sentences=["The plugin is installed by the user; it is great."],
                     sources=[{"title": "Cursor docs", "url": "https://cursor.com/docs/plugins"}])
        second = dict(ANSWER, sentences=["Cursor supports plugins."], sources=[])
        with mock.patch.object(S, "run_claude", side_effect=[first, second]) as run:
            out = S.ask(self.src, selection(PAGE, "Claude Code and Codex only"), "sonnet")
        self.assertEqual(run.call_args_list[1].kwargs.get("research"), False)
        text = self.src.read_text(encoding="utf-8")
        self.assertIn('href="https://cursor.com/docs/plugins"', text)
        self.assertEqual(out["lint"], "")

    def test_lint_sees_page_wide_rules(self):
        """Found on the real page: it uses "validate", and the answer brought "check". The answer
        alone was clean, the page was not. The lint must see the answer together with the page."""
        page = PAGE.replace("<p>Each host has its own plugin format.", "<p>The tool can validate a plugin. Each host has its own plugin format.")
        page = page.replace("<b>Check.</b>", "<b>Compare.</b>")      # before the answer, the page uses "validate" only
        self.assertEqual(B.lint_text(B.prose(page), quiet=True)[0], 0)
        self.src.write_text(page, encoding="utf-8")
        first = dict(ANSWER, sentences=["Cursor can check a plugin."],
                     sources=[{"title": "Cursor docs", "url": "https://cursor.com/docs/plugins"}])
        second = dict(ANSWER, sentences=["Cursor supports plugins."])
        with mock.patch.object(S, "run_claude", side_effect=[first, second]) as run:
            out = S.ask(self.src, selection(page, "Claude Code and Codex only"), "sonnet")
        self.assertEqual(run.call_count, 2)                      # the page-wide finding caused the retry
        self.assertEqual(out["lint"], "")
        text = self.src.read_text(encoding="utf-8")
        self.assertNotIn("checked on", text)
        self.assertEqual(B.lint_text(B.prose(text), quiet=True)[0], 0)

    def test_sources_show_in_the_page_and_the_lint_skips_titles(self):
        ans = dict(ANSWER, sources=[
            {"title": "Plugins | Cursor Docs: the most powerful, seamless way to extend Cursor", "url": "https://cursor.com/docs/plugins"},
            {"title": "bad", "url": "javascript:alert(1)"}])
        out, _ = self.ask(selection(PAGE, "Claude Code and Codex only"), ans)
        text = self.src.read_text(encoding="utf-8")
        self.assertIn('<ol class="answer-sources">', text)
        self.assertIn('href="https://cursor.com/docs/plugins"', text)
        self.assertNotIn("javascript:", text)
        self.assertNotIn("powerful", B.prose(text))
        self.assertEqual(B.lint_text(B.prose(text), quiet=True)[0], 0)


@unittest.skipUnless(os.environ.get("BE_LIVE") == "1", "set BE_LIVE=1 for the real claude -p call")
class ResearchLive(Base):
    """Bug 2, end to end: the real question of the bug report. It uses the Claude subscription."""

    def test_plugin_hosts_are_researched_with_sources(self):
        data = selection(PAGE, "Claude Code and Codex only")
        data["question"] = "research each one separately. maybe they now support plugins."
        out = S.ask(self.src, data, "sonnet")
        text = self.src.read_text(encoding="utf-8")
        block = text[text.index(f'id="{out["id"]}"'):]
        block = block[:block.index("</aside>")]
        print("\n--- live answer ---\n" + block + "\n---")
        self.assertIn('<ol class="answer-sources">', block)
        self.assertGreaterEqual(block.count("<li><a href=\"https://"), 2)
        answer = B.prose(block).lower()
        for name in ("cursor", "copilot", "devin"):
            self.assertIn(name, answer)
        self.assertIn("plugin", answer)
        self.assertNotIn("official docs", answer)
        self.assertEqual(out["lint"], "")


if __name__ == "__main__":
    unittest.main(verbosity=2)
