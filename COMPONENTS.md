# Components

The markup of each component. `template/page.src.html` uses each one once. All are optional. Without `explainer.js`, the page still reads, without numbers and interaction.

## Page

| Component | Markup | Note |
|---|---|---|
| Title block | `<header class="title-block"><h1>…</h1><div class="authors"><div><b>Name</b>Affiliation</div>…</div><div class="meta">…</div></header>` | `\maketitle`: the title between a thick and a thin rule, authors in a centred grid. `.author` and `.date` also work |
| Summary box | `<div class="abstract" data-label="In short"><p>…</p></div>` | the answer first. The heading is "Summary", or the text of `data-label` |
| Contents | `<nav class="toc"></nav>` | `data-depth="1"`: sections only. `data-notoc` on a heading leaves it out |
| Sections | `<h2>`, `<h3>` inside `<main>` | numbered by CSS. `class="nonum"`: no number. `<h4 class="num">` to number an h4 |
| Run-in heading | `<p><span class="para-head">Our contributions.</span>…</p>` | `\paragraph`, bold |
| Paragraphs | `<p>` | justified, no indent, a small space between (NeurIPS). `<p class="noindent">` |
| Words used on the page | `<div class="scroll"><table class="terms"><thead><tr><th>Word</th><th>Meaning</th><th>Example</th></tr></thead><tbody><tr><td id="t-x">Word<div class="wiki"><p>What it is in general.</p></div></td><td>Meaning.</td><td>Value.</td></tr></tbody></table></div>` | the default. Full width, the word in bold, the example in grey, a thin line between rows. Each word has a wiki card (see "Wiki cards") |
| Node card | `<section class="node-card"><header><b>name</b> <span class="tag gray">code</span> <code>file.py: function</code></header><div class="io"><span>Input</span><div>…</div></div><div class="io"><span>Process</span><div>…</div></div><div class="io"><span>Output</span><div>…</div></div></section>` | one node of a process. Rules in [NODES.md](NODES.md) |
| Short word list | `<dl class="terms"><dt>Word</dt><dd>Meaning.</dd></dl>` | the word on the left, its meaning on the right. For two or three words, or for values in a tab |
| Steps | `<ol class="steps"><li><p><b>Title.</b> Text.</p><p><span class="tag blue">code</span></p></li></ol>` | "Step 1", "Step 2" on the left. `data-start="0"` starts at Step 0. `data-label="Phase"` changes the word |
| Quoted example | `<blockquote><p>Step 1: …</p></blockquote>` | grey bar on the left, as the examples of the paper. `.quote` on a `div` does the same |
| Colophon | `<p class="colophon">Preprint. Under review.</p>` | |
| References | `<ol class="references"><li id="key">…</li></ol>` | numbered `[1]`, `[2]` |

Body classes (all optional): `sheet` (the page as a sheet of paper on a grey desk), `indent` (LaTeX article paragraphs: first-line indent, no space), `ragged`, `wide`, `sans`, `cm` (Computer Modern: also add `<link rel="stylesheet" href="cm.css">`).

## Theme

White paper is the default. `explainer.js` adds a Light / Dark button at the top right and saves the choice in the browser. The inline script in the template's `<head>` applies a saved dark choice before the first paint. `<html data-theme="dark">` starts a page in dark. `<html data-theme-toggle="off">` removes the button. Use colour only through the tokens (`var(--ink)`, `var(--c-blue)`, …), so both themes read. The event `explainer:theme` on `document` tells a widget that the theme changed.

## Named boxes (LaTeX environments)

```html
<div class="env" data-env="Note"><p>The worker stops at the first failed check.</p></div>   → "Note. The worker stops …"
```

- `data-env`: any name (Note, Example, Rule, Warning). The head is the name only.
- `data-number` adds a number ("Example 2."). `data-title` adds a title in brackets. Use them only when the page refers to a box by its number. For words, use `dl.terms`, not a box per word.
- `data-style`: none = upright body. `plain` = italic body. `remark` = italic head.
- Hidden detail: `<details class="proof"><summary>Why</summary><p>…</p></details>`. It is closed at first and ends with ∎. Add `open` to show it.
- Any other `<details><summary>…</summary>…</details>` is a quiet disclosure.

## Figures, tables, listings, equations

```html
<figure id="fig-x">…svg or img…<figcaption>Text.</figcaption></figure>          → Figure 1: Text.
<figure class="table" id="tab-x"><figcaption>…</figcaption><div class="scroll"><table>…</table></div></figure>
<figure class="listing" id="lst-x"><figcaption>…</figcaption><pre><code class="language-python">…</code></pre></figure>
<figure data-kind="Diagram">…</figure>                                           → own name and counter
<div class="eq" id="eq-x"><div>\[ E = k \cdot c \cdot N \]</div></div>           → numbered (1)
```

- `figure.wide`: wider than the text column. `data-nonum` on a figure: no number.
- Tables use booktabs rules. `td.r` and `td.c` align right and centre. `<tr class="midrule">` adds a rule.
- Put a wide table or SVG in `<div class="scroll">`.
- Code in a table cell never breaks inside a word. `explainer.js` keeps a short value (`pytest`, `ubuntu-latest`) on one line, breaks a command only at its spaces, and breaks a long path only after a `/`. On a phone, a wide table scrolls inside its `.scroll` box.

## References, notes, terms

| Component | Markup | Result |
|---|---|---|
| Citation | `<span class="cite" data-ref="key1 key2"></span>` | "[1, 2]", each linked to its `<li id="key">` in `ol.references`, with a hover preview. A wrong key shows `?` |
| Reference | `<a class="ref" href="#fig-x"></a>` | "Figure 1", "Section 2.1", "Note 3" (a numbered box), "(1)". `data-style="num"` gives the number only. Text inside the link stays as written. A wrong id shows `??` |
| Footnote | `<span class="fn">text</span>` | numbered note at the end, with a hover preview |
| Margin note | `<span class="marginnote">text</span>` | in the right margin on wide screens, inline on small ones |
| Term | `<a class="term" href="#dfn-x">word</a>` | shows the block that holds `<dfn id="dfn-x">` on hover or focus |
| Peek card | `<div class="peek" id="peek-x"><div class="peek-fig"><svg class="tikz">…</svg></div><p><b>Name</b></p><p>Two or three sentences.</p></div>`, and `<a class="term" href="#peek-x">word</a>` in the text | as the page previews of Wikipedia: on hover (on a phone: on tap) a card shows the small diagram on top and the text below. A second tap follows the link. Put the cards in a section "Short explanations" near the end: there they read without JavaScript and in print, diagram on the right |

### Wiki cards: one for each word in the table

- Markup: put `<div class="wiki"><p>…</p></div>` in the first cell of each `table.terms` row, after the word. Give the cell an id (`t-x`).
- Result: the table hides the text. The word gets a dotted line. A hover or keyboard focus on it (on a phone: a tap) shows a text-only card: the word in bold, then the text. In print, the text shows under the word.
- A link `<a class="term" href="#t-x">word</a>` anywhere in the text shows the same card.
- The text, as the first lines of a Wikipedia article: what kind of thing it is, who makes or uses it, where the reader sees it, and what it looks like. Two to four short sentences in STE. No diagram, no values of the worked example.
- Do not repeat the Meaning column. Meaning says what the word does on this page. The wiki card gives the background that a reader needs before the meaning makes sense. For example, for "ALV grid": a table on an SAP screen, like a small spreadsheet, with column headers, sort and filter buttons, and a toolbar above it.
- A word that also needs a picture keeps its peek card too. The wiki card stays text only.

### Peek cards: when and how

- Use a peek card for an idea that is hard or abstract, and that a small picture explains better than words: "image tile", "replay", "check digit", "bounding box". For plain words of the page, use the `table.terms` table.
- The text: the name, then at most three short sentences in STE. Say what it is, then why it matters on this page.
- The diagram: one idea, at most about 6 shapes. A viewBox of about 260 × 80 to 260 × 150. Labels in `.small`. Use the colour tokens, so dark mode works.
- Use the values of the worked example in the diagram, when possible.
- Link each mention that a reader can trip on, not every mention. The first mention in each section is enough.

### Answers (select text, then Ask)

`scripts/serve.py` serves the page on `127.0.0.1` and adds an **Ask** button. The button shows when the reader selects text in `<main>`. The reader types a question. The page shows "Claude is thinking" while `claude -p` runs. Then serve.py writes an answer block into the `.src.html`, builds the `.html` again, and the page reloads at the answer.

```html
<aside class="peek answer" id="ans-why-a-request-gets-only-one-reason"
       data-q="the question as typed" data-sel="the selected text" data-date="2026-11-23">
  <div class="peek-fig"><svg class="tikz" viewBox="0 0 260 110">…</svg></div>   <!-- only when a diagram helps -->
  <p><b>Why a request gets only one reason</b></p>
  <p>Two to four STE sentences.</p>
  <p class="answer-src-head">Sources, read on 2026-11-23:</p>   <!-- only after web research -->
  <ol class="answer-sources">
    <li><a href="https://cursor.com/docs/plugins">Cursor plugins</a></li>
  </ol>
</aside>
```

- Place: directly after the top-level block of `<main>` that holds the selection. Text in a table, a list or a figure gets its answer after that whole table, list or figure.
- Each top-level block has a fingerprint of its source (`data-ask-sig`). serve.py finds the block by this fingerprint, so a change to the source after the page loaded does not move the answer. When the block itself changed, the Ask box asks the reader to reload the page.
- Research: when the page does not give the facts, `claude -p` uses WebSearch and WebFetch, and only these two tools. For a question about several items, it checks each item separately. Each fact comes from a source in `ol.answer-sources`. The linter skips that list, because page titles are names.
- Look: a peek card in the text flow, a blue bar on the left and an "Answer" tag. The title is the question as a short STE heading. The question as typed stays in `data-q`, so the linter does not read it.
- STE: serve.py lints the answer together with the whole page, because some rules apply to the whole page. When the answer adds a finding, Claude writes the answer again one time, with no new search. The server log shows the result.
- The block is plain markup. Edit it or delete it in the `.src.html` like any other block. It shows in print and from a `file://` link.
- Errors show in the Ask box. The possible errors are: `claude` not found, not logged in (run `claude`, then `/login`), the page changed (reload the page), a timeout after 600 seconds.
- Tests: `python3 tests/test_ask.py`. `BE_LIVE=1` adds one real research call.

### Comments (select text, then Comment)

serve.py also adds a **Comment** button next to **Ask**. The reader selects text, clicks **Comment**, types a note and clicks **Save**. serve.py does not call Claude. It writes the comment into the `.src.html` at the same place as an answer, builds the `.html` again, and the page reloads at the comment.

```html
<aside class="comment" id="cmt-2" data-state="open" data-date="2026-11-23">
  <blockquote class="comment-quote">two problems</blockquote>
  <p class="comment-note">Give one example with two problems &amp; the reason it gets.</p>
</aside>
```

After `comments.py --resolve cmt-2 --reply "…"`:

```html
<aside class="comment" id="cmt-2" data-date="2026-11-23" data-state="resolved" data-resolved="2026-11-24">
  <blockquote class="comment-quote">two problems</blockquote>
  <p class="comment-note">Give one example with two problems &amp; the reason it gets.</p>
  <p class="comment-reply">Added one example with two problems to the Note.</p>
</aside>
```

- Look: an orange dashed box with the head "Comment" and the date. `explainer.js` lights the quote in the block before the comment (or in its `<li>`). A hover on the light marks the box. A click on the light goes to the box. A resolved comment is grey, and its quote has no light.
- The ids are `cmt-1`, `cmt-2`, … in the order of the comments.
- `build.py --lint` and `build.py --text` skip each `aside.comment`. A note is not page text, so it does not need STE.
- From a `file://` link the page shows the comments, but it has no Ask or Comment button. Print hides the resolved comments.
- `comments.py <src>` lists the open comments. Add `--all` for all comments, and `--json` for JSON. `--resolve <id> --reply "<text>"` marks one comment as resolved. `--delete <id>` removes one comment. Both build the `.html` again.

## Inline marks

| Component | Markup |
|---|---|
| Tag | `<span class="tag blue">code</span>`, `.solid` for a filled tag. Colours: `red blue green orange violet gray`, or `style="--c: #…"` |
| Box | `<div class="box" style="--c: var(--c-blue)"><div class="box-title">Title</div><div class="box-body">…</div></div>`. `.shaded` fills it, `.plain` is a left rule only |
| Small caps, highlight, muted | `<span class="sc">`, `<mark>`, `<span class="muted">` |
| Description list | `<dl>` (run-in), `<dl class="stacked">` |

## Code and math

- Code block: `<pre><code class="language-xyz">`. It is always dark, in both themes (tokens `--code-bg`, `--code-fg`, `--code-dim`). highlight.js loads from cdnjs only when such a block exists. `data-file="path"` on `<pre>` prints a file name above it. Every block gets a copy button (`data-nocopy` removes it).
- Math: `\( … \)` inline, `\[ … \]` or `$$ … $$` display. KaTeX loads from cdnjs only when the page has math. `<body data-math="dollars">` also enables `$ … $`.
- Mermaid: `<pre class="mermaid">graph LR; A-->B</pre>`. Mermaid loads from jsDelivr only when such a block exists.
- Offline, these three stay as plain text. The rest of the page works.

## Diagrams (SVG, in the figure style of the paper: sans-serif labels, rounded boxes)

```html
<svg class="tikz" viewBox="0 0 600 120" width="600">
  <g class="node" style="--c: var(--c-blue)"><rect x="10" y="30" width="120" height="50" rx="6"/><text class="head" x="70" y="60" text-anchor="middle">step</text></g>
  <path class="edge" d="M130 55 H200" marker-end="url(#arrow)"/>
  <text class="lbl" x="165" y="48" text-anchor="middle">label</text>
</svg>
```

`.head` is a bold label. `.node.fill` tints the shape, `.node.double` draws a thick border. `.edge.dashed`, `.group` (dotted frame), `.small` (secondary text). `url(#arrow)` works in any SVG on the page. Colours come from the tokens, so dark mode works.

## Interactive parts

| Component | Markup | Behaviour |
|---|---|---|
| Tabs | `<div class="tabs"><div data-tab="A">…</div><div data-tab="B">…</div></div>` | one pane at a time. `data-open` picks the first pane |
| Stepper | `<ol class="stepper" data-figure="#fig-x"><li data-show=".s1">…</li></ol>` | one step at a time with Back / Next / Show all. With `data-figure`, the figure elements that match `data-show` light up and the others fade |
| Linked highlight | `<span class="hl" data-hl="k">…</span>` and `data-hl="k"` on any element or SVG group | hover or focus lights every element with that key |
| Live values | `<input type="range" data-var="n" …>`, `<output data-expr="n * 2"></output>`, `data-show-if="n > 3"` | expressions are JavaScript over the variables. `data-fixed="2"` sets the decimals. Event `explainer:vars` on `document` |
| Widget | `<div data-widget="name"></div>` and, after `explainer.js`: `Explainer.widget("name", (el, {vars, set}) => { … })` | any custom code. `Explainer.load(url)` loads a library. `Explainer.refresh()` runs the numbering again after you add markup |

## Look

Change tokens in the page's own `<style>`: `--measure`, `--size`, `--leading`, `--indent`, `--parskip`, `--paper`, `--desk`, `--ink`, `--link` (hyperref purple by default), `--c-*`, `--font-serif`, `--font-sans` (diagrams), `--font-mono`. A token set in `:root` applies to light only: set the dark value too, in the page's own `:root[data-theme="dark"]` block. Print hides the controls and opens all panes.
