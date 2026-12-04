---
name: browser-explainer
description: Explainer page - a local HTML page in the style of a LaTeX paper that explains a topic in Simplified Technical English. The build prints a file:// link that the user clicks to open the page in a browser. Use when the user asks for an explainer, an explanation page, or to "explain it in the browser".
---

# Browser explainer

A local HTML page that looks like a LaTeX paper (NeurIPS style: Times, a title between two rules, numbered sections, booktabs tables). White paper by default, with a Light / Dark button. Code blocks are always dark.

**The goal is a page that is easy to understand.** The LaTeX look is only the frame. Every choice serves a reader who does not know the topic yet.

```
template/page.src.html   starter page: each component once, with short comments
template/explainer.css   the look; every value is a token on :root
template/explainer.js    numbers, references, citations, contents, footnotes, Light/Dark, interactive parts
template/cm.css          optional Computer Modern look
template/fonts/          Tinos (Times clone, OFL) and Latin Modern (GUST)
scripts/build.py         page.src.html → page.html (one file); --lint runs the STE check; the last line is the file:// link
scripts/serve.py         serves the page on 127.0.0.1 with "Ask" and "Comment" buttons; both write into page.src.html
scripts/comments.py      lists the open reader comments of a page; --resolve marks one as done
tests/test_ask.py        tests for Ask: where the answer goes, web research (BE_LIVE=1 for one real call)
COMPONENTS.md            the markup of each component
NODES.md                 how to explain the nodes of a process: input, process, output
```

## Steps

1. **Load `asd-ste100`.** All page text is Simplified Technical English: headings, captions, terms, steps, figure labels. The `--lint` option uses its linter: the `asd-ste100` skill folder next to this one, or the file that `STE_LINT` names.
2. **Find the content.** Read the sources (code, docs, issues) until you can give the answer in two to five short sentences. That is the "In short" box.
3. **Pick the folder.** Use the folder the user names. Else a git-ignored folder of the current project (for example `local-data/explainer/`). Else `~/Documents/explainers/`. The page stays on this computer: never publish it to a hosting service.
4. **Start from the template.** Copy `template/page.src.html` to `<folder>/<slug>.src.html`. Keep `href="explainer.css"` and `src="explainer.js"`: the build finds them in this skill. Replace the sample content. Delete the components that the topic does not need. For the markup, read [COMPONENTS.md](COMPONENTS.md).
5. **Build and lint.** `python3 <skill>/scripts/build.py <folder>/<slug>.src.html --lint`, where `<skill>` is the folder of this file (on Windows: `py`). The build writes `<slug>.html` and runs the STE linter on the visible text. Fix every finding in the source and build again. Done when the linter shows 0 violations. The last line of the output is the link of the page. The page is one self-contained file: the styles, the fonts and the interactive parts work from a `file://` link, with no server.
6. **Check once.** Take one screenshot, or open the page. Fix what is broken: a `??` reference or a `[?]` citation (wrong id), text cut off, a diagram label on a line. Look at each table too: a word or a short code value must never break over two lines. Done when every reference and citation has a number, every figure fits at desktop and phone width, and no table cell splits a word.
7. **Start the helper.** Always start serve.py in the background, so that the page has the Ask and Comment buttons (see "Ask a question in the page"). If a helper for the same page already runs, use it. If the port is busy, use `--port` with a free port.
8. **Give the links.** End the reply with three lines: the `http://127.0.0.1:<port>/` link of the helper, the `file://` link from step 5, then the absolute path of `<slug>.html`. Write the links as plain text, not in a code block, so that the chat or the terminal makes them clickable. For example: `file:///Users/me/Documents/explainers/<slug>.html`. A subagent that builds the page does not start the helper: the parent starts it after the subagent finishes.

   Do not embed the page in the chat, and do not make an artifact of it. Add `--open` to step 5 only when the user asks you to open the page.

## Ask a question in the page

Step 7 starts the helper (it runs until Ctrl+C, or until the background task stops):

```
python3 <skill>/scripts/serve.py <folder>/<slug>.src.html
```

Give the user the last line of the output (`http://127.0.0.1:8765/`). The user selects text, clicks **Ask** and types a question. The helper runs `claude -p` with the Claude subscription (no API key). When the page does not give the facts, Claude searches the web and lists its sources in the answer. serve.py writes the answer block directly after the selected block in `<slug>.src.html`. For text in a table, list or figure, the answer goes after that whole table, list or figure. Then serve.py builds `<slug>.html` again and reloads the page. The answer stays in the file. Options: `--port`, `--model` (default `sonnet`), `--open`. From a `file://` link the page has no Ask button and no Comment button. The markup of the answer block is in "Answers" in [COMPONENTS.md](COMPONENTS.md).

## Comments

In the page that serve.py serves, the user selects text, clicks **Comment** and types a note. There is no Claude call. serve.py writes the note into `<slug>.src.html` after the selected block, as `<aside class="comment" data-state="open">`. The page shows the note in an orange box and lights the quoted text. The STE lint skips comments.

When the user says "read the comments", do these steps:

1. Run `python3 <skill>/scripts/comments.py <folder>/<slug>.src.html --json`. Each item has `id`, `line`, `heading`, `quote` and `note`.
2. For each comment, edit the page text near the quote in `<slug>.src.html`. Do what the note asks. Do not edit or move the `<aside class="comment">` itself.
3. Run `python3 <skill>/scripts/comments.py <folder>/<slug>.src.html --resolve <id> --reply "<one STE line: what you changed>"`. The comment stays in the file, marked as resolved.
4. Run step 5 of "Steps" again (build and lint).

When a note is not clear, ask the user. Do not resolve it. `--delete <id>` removes a comment, but only when the user asks for that. The markup is in "Comments" in [COMPONENTS.md](COMPONENTS.md).

## How to explain

- **STE always.** One idea per sentence. Active voice: name who does the action. At most 20 words in a step, 25 in a description. No semicolons. The same word for the same thing on the whole page.
- **Answer first.** The "In short" box gives the answer in plain words. The sections give the mechanism and an example.
- **Plain labels.** Write headings that a newcomer understands: "Words used on this page", "The steps", "One case from start to end", "What this page does not cover". Academic labels ("Definition 1 (Stratum).", "Abstract", "Desiderata") make a page harder to read.
- **Words first, in a table.** Put each special word in `table.terms` with three columns: Word, Meaning (one or two short sentences), Example (a concrete value from the worked example). Then use the word the same way on the whole page. Use tables also for any set of items that share the same attributes.
- **A wiki card for each word in the table.** Every row of `table.terms` gets a text-only card, as the page previews of Wikipedia do. A hover on the word shows it. The card says what the thing is in general, for a reader who never saw it: what kind of thing it is, who makes or uses it, and what it looks like on the screen or in a file. Two to four short sentences, no diagram. If the word is an acronym or an abbreviation, the card starts with what its letters mean ("ALV: ABAP List Viewer"). Give the long form only in the card, not on the rest of the page. Do not repeat the Meaning column: that column says what the word means on this page. Link hard mentions in the text to the row (`<a class="term" href="#t-x">`). See "Wiki cards" in [COMPONENTS.md](COMPONENTS.md).
- **A hover card for each hard idea.** When an idea is complex or abstract (for example "image tiles"), give it a peek card: a small diagram and two or three short sentences. A hover on the word shows the card, as the page previews of Wikipedia do. See "Peek cards" in [COMPONENTS.md](COMPONENTS.md).
- **Nodes: input, process, output.** When the page explains a process, code or a pipeline, read [NODES.md](NODES.md) first. For each node, always state its input, the process in between, and its output.
- **Steps as steps.** Use `ol.steps` ("Step 1", plain text, no capitals). One step: what happens, who does it (a `.tag`), what comes out. With three steps or more, also draw a figure.
- **One worked example: simple, and from the reader's own work.** One concrete case, from input to output. Take it from what the reader does now, as the conversation shows it. A question about a task gets that same task as the example: "How do I connect to the robot VM?" gets the real connection steps, with their screenshots, and nothing more. A general question gets the simplest case from the reader's own work: "How does SAP work?", asked by a reader who works on transaction F110, gets F110 as the example, not a sales order. Never use an example from outside the reader's work when one from it exists.
- **Real screenshots when you can get them.** A real screenshot makes a page concrete: the reader sees the screen that they will use. Use one for each screen, window or step that the reader must find or recognize. Get it from the real system (a robot, an app, a terminal), or ask the user for it. Look at each image before you use it, and black out passwords, API keys, tokens and session cookies. When you cannot get a screenshot, put a clearly marked placeholder and say so in the reply. A drawing replaces a screenshot only for an idea that has no screen.
- **Name exact things.** File paths, function names, commands, versions and the commit. List the sources at the end.
- **Say what is not covered.** Put what you did not check, and what is not merged, in the box "What this page does not cover".
- **Interactive only when it helps the reader:** a stepper for a sequence in a figure, tabs for views of one thing, live values for a number that depends on others.
- **Real data is allowed.** The page stays on this computer, so examples and screenshots can use the real values of the reader's work. Only passwords, API keys, tokens and session cookies never go into a page.
