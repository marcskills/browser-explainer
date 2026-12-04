/* explainer.js — optional behaviour for explainer.css pages.
 *
 * Every feature runs only when its markup is on the page. Nothing here is required:
 * delete a block, or the whole file, and the page still reads.
 *
 *   numbering      .env[data-env], figure > figcaption, .eq, h2/h3      → labels + numbers
 *   references     <a class="ref" href="#id"></a>                       → "Figure 2", "Section 1.3"
 *   citations      <span class="cite" data-ref="id1 id2"></span>        → "[3, 7]" from <ol class="references"><li id="id1">
 *   theme          white by default; a Light / Dark button (top right). <html data-theme-toggle="off"> removes it
 *   contents       <nav class="toc"></nav>                              → list of h2/h3
 *   footnotes      <span class="fn">text</span>                         → numbered notes at the end
 *   glossary       <dfn id="x">term</dfn> … <a class="term" href="#x">  → definition on hover/click
 *   peek cards     <div class="peek" id="x"> diagram + text </div> … <a class="term" href="#x"> → card on hover/tap
 *   wiki cards     table.terms: <td id="t-x">Word<div class="wiki"><p>…</p></div></td> → text-only card on hover/tap
 *                  of the word, and of each <a class="term" href="#t-x"> in the text
 *   ask            served by scripts/serve.py: select text → "Ask" → Claude writes an <aside class="peek answer">
 *   comments       <aside class="comment" data-state="open"> (serve.py "Comment") → a note box + its quote lit in the text
 *   tabs           <div class="tabs"><div data-tab="A">…</div>…</div>
 *   stepper        <ol class="stepper" data-figure="#fig">  <li data-show=".sel">
 *   highlight      <span class="hl" data-hl="k">  lights every [data-hl~="k"]
 *   live values    <input data-var="n"> … <output data-expr="n * 2">
 *   widgets        <div data-widget="name"> + Explainer.widget("name", el => { … })
 *   code           <pre><code class="language-py"> → highlight.js (CDN), copy button
 *   math           \( … \), \[ … \], $$ … $$ (and $ … $ with <body data-math="dollars">) → KaTeX (CDN)
 *   mermaid        <pre class="mermaid"> → Mermaid (CDN)
 *   arrows         marker-end="url(#arrow)" in any SVG
 */
(function () {
  "use strict";
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const widgets = {};
  const vars = {};
  const CDN = {
    hljs: "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js",
    katexCss: "https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.css",
    katex: "https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.js",
    katexAuto: "https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/contrib/auto-render.min.js",
    mermaid: "https://cdn.jsdelivr.net/npm/mermaid@10.9.1/dist/mermaid.min.js",
  };

  function load(src) {
    return new Promise((ok, fail) => {
      const s = document.createElement("script");
      s.src = src; s.onload = ok; s.onerror = fail;
      document.head.appendChild(s);
    });
  }
  function css(href) {
    const l = document.createElement("link");
    l.rel = "stylesheet"; l.href = href;
    document.head.appendChild(l);
  }
  function slug(text) {
    return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "x";
  }
  function ensureId(el, prefix) {
    if (!el.id) {
      let base = prefix + "-" + slug(el.textContent), id = base, i = 2;
      while (document.getElementById(id)) id = base + "-" + i++;
      el.id = id;
    }
    return el.id;
  }

  /* ---------- numbering ---------- */
  const labels = {};   // id → "Figure 2"

  function numberHeadings() {
    let h2 = 0, h3 = 0;
    $$("main h2, main h3, .page h2, .page h3").forEach((h) => {
      if (h.closest(".title-block, nav.toc")) return;
      const id = ensureId(h, "sec");
      if (h.classList.contains("nonum")) { labels[id] = labels[id] || "Section"; return; }
      if (h.tagName === "H2") { h2++; h3 = 0; labels[id] = "Section " + h2; }
      else { h3++; labels[id] = "Section " + h2 + "." + h3; }
      h.dataset.num = labels[id].slice(8);
    });
  }

  function numberEnvs() {
    const counters = {};
    $$(".env[data-env]").forEach((env) => {
      if (env.querySelector(":scope > .env-head, :scope > p > .env-head")) return;
      // Simple by default: the head is the name only ("Example."). data-number adds a number
      // ("Example 2."); data-title adds a title in brackets ("Example 2 (Clean case).").
      const name = env.dataset.env;
      const key = env.dataset.counter || name;
      const noNum = !env.hasAttribute("data-number");
      const n = noNum ? "" : (counters[key] = (counters[key] || 0) + 1);
      const head = document.createElement("span");
      head.className = "env-head";
      head.textContent = name + (noNum ? "" : " " + n);
      if (env.dataset.title) {
        const t = document.createElement("span");
        t.className = "env-title";
        t.textContent = " (" + env.dataset.title + ")";
        head.appendChild(t);
      }
      head.appendChild(document.createTextNode("."));
      const first = env.firstElementChild;
      if (first && first.tagName === "P") first.prepend(head, " ");
      else env.prepend(head);
      if (env.id) labels[env.id] = name + (noNum ? "" : " " + n);
    });
  }

  function numberFigures() {
    const counters = {};
    $$("figure").forEach((fig) => {
      const cap = fig.querySelector(":scope > figcaption");
      if (!cap || cap.querySelector(".cap-label") || fig.hasAttribute("data-nonum")) return;
      const kind = fig.dataset.kind || (fig.classList.contains("table") ? "Table"
                 : fig.classList.contains("listing") ? "Listing" : "Figure");
      const n = (counters[kind] = (counters[kind] || 0) + 1);
      const label = document.createElement("span");
      label.className = "cap-label";
      label.textContent = kind + " " + n;
      cap.prepend(label);
      if (fig.id) labels[fig.id] = kind + " " + n;
    });
  }

  function numberEquations() {
    let n = 0;
    $$(".eq").forEach((eq) => {
      if (eq.hasAttribute("data-nonum")) return;
      eq.dataset.num = ++n;
      if (eq.id) labels[eq.id] = "(" + n + ")";
    });
  }

  function fillRefs() {
    $$("a.ref").forEach((a) => {
      const id = (a.getAttribute("href") || "").slice(1);
      if (!id || a.dataset.filled) return;
      if (a.textContent.trim() === "") {
        let text = labels[id];
        if (!text) { text = "??"; console.warn("explainer: no label for #" + id); }   // LaTeX's "??"
        if (a.dataset.style === "num") text = text.replace(/^[^\d(]+/, "");
        a.textContent = text;
      }
      a.dataset.filled = "1";
    });
  }

  /* ---------- citations ---------- */
  function citations() {
    const num = {};
    $$("ol.references > li[id]").forEach((li) => { num[li.id] = Array.from(li.parentNode.children).indexOf(li) + 1; });
    $$(".cite[data-ref]").forEach((c) => {
      if (c.dataset.filled) return;
      c.dataset.filled = "1";
      const keys = c.dataset.ref.split(/[\s,]+/).filter(Boolean);
      c.textContent = "[";
      keys.forEach((k, i) => {
        if (i) c.append(", ");
        const a = document.createElement("a");
        a.href = "#" + k;
        a.textContent = num[k] || "?";
        if (!num[k]) console.warn("explainer: no reference #" + k);
        popoverOn(a, () => (document.getElementById(k) || { innerHTML: "<em>No reference found.</em>" }).innerHTML);
        c.append(a);
      });
      c.append("]");
    });
  }

  /* ---------- theme toggle ---------- */
  const THEME_KEY = "explainer-theme";
  const ICONS = {
    light: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    dark: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
  };
  // White paper is the default. The button switches Light ↔ Dark and the browser keeps the choice.
  function applyTheme(mode) {
    const root = document.documentElement;
    if (mode === "dark") root.dataset.theme = "dark"; else delete root.dataset.theme;
    try { localStorage.setItem(THEME_KEY, mode); } catch (e) { /* private window: the choice lasts for this view only */ }
  }
  function themeToggle() {
    const root = document.documentElement;
    if (root.dataset.themeToggle === "off" || document.querySelector(".theme-toggle")) return;
    const order = ["light", "dark"];
    let mode = root.dataset.theme === "dark" ? "dark" : "light";
    const b = document.createElement("button");
    b.type = "button"; b.className = "theme-toggle";
    const show = () => {
      b.innerHTML = ICONS[mode] + '<span class="label">' + mode[0].toUpperCase() + mode.slice(1) + "</span>";
      b.setAttribute("aria-label", "Theme: " + mode + ". Change theme");
      b.title = "Theme: " + mode;
    };
    b.addEventListener("click", () => {
      mode = order[(order.indexOf(mode) + 1) % order.length];
      applyTheme(mode); show();
      document.dispatchEvent(new CustomEvent("explainer:theme", { detail: { mode } }));
    });
    show();
    document.body.appendChild(b);
  }
  try {
    if (localStorage.getItem(THEME_KEY) === "dark" && !document.documentElement.dataset.theme) document.documentElement.dataset.theme = "dark";
  } catch (e) { /* no storage */ }

  /* ---------- contents ---------- */
  function toc() {
    $$("nav.toc").forEach((nav) => {
      if (nav.dataset.built) return;
      const ol = document.createElement("ol");
      $$("main h2, main h3, .page h2, .page h3").forEach((h) => {
        if (h.closest(".title-block, nav.toc") || h.hasAttribute("data-notoc")) return;
        if (nav.dataset.depth === "1" && h.tagName === "H3") return;
        const li = document.createElement("li");
        li.className = h.tagName === "H2" ? "l2" : "l3";
        const num = document.createElement("span");
        num.className = "n"; num.textContent = h.dataset.num || "";
        const a = document.createElement("a");
        a.href = "#" + h.id; a.textContent = h.textContent;
        const dots = document.createElement("span"); dots.className = "dots";
        li.append(num, a, dots);
        ol.appendChild(li);
      });
      nav.appendChild(ol);
      nav.dataset.built = "1";
    });
  }

  /* ---------- footnotes ---------- */
  function footnotes() {
    const notes = $$(".fn");
    if (!notes.length) return;
    const host = document.querySelector("main") || document.querySelector(".page") || document.body;
    let sec = document.querySelector("section.footnotes");
    if (!sec) { sec = document.createElement("section"); sec.className = "footnotes"; sec.appendChild(document.createElement("ol")); host.appendChild(sec); }
    const ol = sec.querySelector("ol");
    notes.forEach((fn, i) => {
      const n = ol.children.length + 1;
      const li = document.createElement("li");
      li.id = "fn-" + n;
      li.innerHTML = fn.innerHTML + ' <a href="#fnref-' + n + '" aria-label="back">↩</a>';
      ol.appendChild(li);
      const sup = document.createElement("sup");
      sup.className = "fnref";
      sup.innerHTML = '<a id="fnref-' + n + '" href="#fn-' + n + '">' + n + "</a>";
      fn.replaceWith(sup);
      popoverOn(sup.querySelector("a"), () => fn.innerHTML);
    });
  }

  /* ---------- popovers (glossary terms, footnotes) ---------- */
  let pop = null, popTimer = null, tapped = null;
  function showPopover(anchor, html) {
    hidePopover();
    pop = document.createElement("div");
    pop.className = "popover"; pop.innerHTML = html;
    if (pop.querySelector(".peek-card")) pop.classList.add("peek-pop");
    document.body.appendChild(pop);
    const r = anchor.getBoundingClientRect();
    const w = pop.offsetWidth;
    const left = Math.max(8, Math.min(window.scrollX + r.left, window.scrollX + document.documentElement.clientWidth - w - 8));
    pop.style.left = left + "px";
    pop.style.top = (window.scrollY + r.bottom + 6) + "px";
    pop.addEventListener("mouseenter", () => clearTimeout(popTimer));
    pop.addEventListener("mouseleave", hidePopover);
  }
  function hidePopover() { if (pop) { pop.remove(); pop = null; } tapped = null; }
  function popoverOn(el, html) {
    el.addEventListener("mouseenter", () => { clearTimeout(popTimer); showPopover(el, html()); });
    el.addEventListener("mouseleave", () => { popTimer = setTimeout(hidePopover, 250); });
    el.addEventListener("focus", () => showPopover(el, html()));
    el.addEventListener("blur", () => { popTimer = setTimeout(hidePopover, 250); });
  }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") hidePopover(); });

  // A term that points at a .peek shows the whole card: small diagram on top, short text below
  // (as the page previews of Wikipedia). Any other target shows the block that holds it.
  // A wiki card: the word of a table.terms row and its hidden <div class="wiki">, as text only.
  function wikiHTML(cell) {
    const wiki = cell.querySelector(":scope > .wiki");
    const word = cell.cloneNode(true);
    $$(".wiki", word).forEach((el) => el.parentNode.removeChild(el));
    return '<div class="peek-card wiki-card"><p><b>' + word.textContent.trim() + "</b></p>" + wiki.innerHTML + "</div>";
  }
  function termHTML(a) {
    const target = document.getElementById((a.getAttribute("href") || "").slice(1));
    if (!target) return "<em>No definition found.</em>";
    const row = target.closest("table.terms tr");
    const cell = row && row.querySelector(":scope > td:first-child");
    if (cell && cell.querySelector(":scope > .wiki")) return wikiHTML(cell);
    const peek = target.closest(".peek");
    if (peek) {
      const card = peek.cloneNode(true);
      [card, ...$$("[id]", card)].forEach((el) => el.removeAttribute("id"));   // no duplicate ids
      return '<div class="peek-card">' + card.innerHTML + "</div>";
    }
    const block = target.closest(".env, p, li, dd, .box") || target;
    return block.innerHTML;
  }
  const noHover = () => window.matchMedia && matchMedia("(hover: none)").matches;
  function glossary() {
    $$("a.term").forEach((a) => {
      if (a.dataset.bound) return;
      a.dataset.bound = "1";
      popoverOn(a, () => termHTML(a));
      // phones have no hover: the first tap shows the card, a tap on the open term follows the link
      a.addEventListener("click", (e) => {
        if (!noHover() || (pop && tapped === a)) return;
        e.preventDefault();
        showPopover(a, termHTML(a));
        tapped = a;
      });
    });
  }
  // Each word in table.terms that has a <div class="wiki"> gets a text-only card on hover, focus or tap.
  function wikiWords() {
    $$("table.terms td:first-child").forEach((cell) => {
      if (cell.dataset.bound || !cell.querySelector(":scope > .wiki")) return;
      cell.dataset.bound = "1";
      const w = document.createElement("span");
      w.className = "wiki-word"; w.tabIndex = 0;
      [...cell.childNodes].filter((n) => !(n.nodeType === 1 && n.classList.contains("wiki"))).forEach((n) => w.appendChild(n));
      cell.insertBefore(w, cell.firstChild);
      popoverOn(w, () => wikiHTML(cell));
      w.addEventListener("click", (e) => {
        if (!noHover()) return;
        e.preventDefault();
        if (pop && tapped === w) { hidePopover(); return; }
        showPopover(w, wikiHTML(cell)); tapped = w;
      });
    });
  }
  document.addEventListener("click", (e) => {
    if (pop && !pop.contains(e.target) && !e.target.closest("a.term, sup.fnref, .wiki-word")) hidePopover();
  });

  /* ---------- tabs ---------- */
  function tabs() {
    $$(".tabs").forEach((box, k) => {
      if (box.dataset.built) return;
      const panes = $$(":scope > [data-tab]", box);
      const bar = document.createElement("div");
      bar.className = "tab-bar"; bar.setAttribute("role", "tablist");
      panes.forEach((pane, i) => {
        const b = document.createElement("button");
        b.type = "button"; b.textContent = pane.dataset.tab; b.setAttribute("role", "tab");
        b.addEventListener("click", () => select(i));
        bar.appendChild(b);
        pane.setAttribute("role", "tabpanel");
      });
      function select(i) {
        panes.forEach((p, j) => { p.hidden = i !== j; });
        $$("button", bar).forEach((b, j) => b.setAttribute("aria-selected", String(i === j)));
      }
      box.prepend(bar);
      select(Math.max(0, panes.findIndex((p) => p.hasAttribute("data-open"))));
      box.dataset.built = "1";
    });
  }

  /* ---------- stepper ---------- */
  function steppers() {
    $$("ol.stepper").forEach((ol) => {
      if (ol.dataset.built) return;
      ol.dataset.built = "1";
      const items = $$(":scope > li", ol);
      const fig = ol.dataset.figure ? document.querySelector(ol.dataset.figure) : null;
      const showAllFirst = ol.hasAttribute("data-all");
      let i = 0, all = showAllFirst;
      if (fig) {
        items.forEach((li) => { if (li.dataset.show) $$(li.dataset.show, fig).forEach((el) => el.setAttribute("data-step-item", "")); });
      }
      const wrap = document.createElement("div");
      wrap.className = "stepper-wrap";
      const bar = document.createElement("div");
      bar.className = "stepper-controls";
      const prev = btn("← Back"), next = btn("Next →"), toggle = btn(""), count = document.createElement("span");
      count.className = "count";
      bar.append(prev, next, count, toggle);
      ol.before(wrap); wrap.append(bar, ol);
      prev.onclick = () => { all = false; go(i - 1); };
      next.onclick = () => { all = false; go(i + 1); };
      toggle.onclick = () => { all = !all; go(i); };
      ol.addEventListener("click", (e) => { const li = e.target.closest("li"); if (li && all) go(items.indexOf(li)); });
      function btn(t) { const b = document.createElement("button"); b.type = "button"; b.textContent = t; return b; }
      function go(k) {
        i = Math.max(0, Math.min(items.length - 1, k));
        ol.classList.toggle("one", !all);
        items.forEach((li, j) => li.classList.toggle("current", j === i));
        prev.disabled = i === 0; next.disabled = i === items.length - 1;
        count.textContent = "Step " + (i + 1) + " of " + items.length;
        toggle.textContent = all ? "One at a time" : "Show all";
        if (fig) {
          fig.classList.add("dim-others");
          $$("[data-step-item]", fig).forEach((el) => el.classList.remove("lit"));
          const sel = items[i].dataset.show;
          if (sel) $$(sel, fig).forEach((el) => el.classList.add("lit"));
        }
      }
      go(0);
    });
  }

  /* ---------- linked highlight ---------- */
  function highlights() {
    $$(".hl[data-hl]").forEach((el) => {
      if (el.dataset.bound) return;
      el.dataset.bound = "1";
      el.tabIndex = el.tabIndex < 0 ? 0 : el.tabIndex;
      const on = () => el.dataset.hl.split(/\s+/).forEach((k) => $$('[data-hl~="' + k + '"]').forEach((t) => t !== el && t.classList.add("hl-on")));
      const off = () => $$(".hl-on").forEach((t) => t.classList.remove("hl-on"));
      el.addEventListener("mouseenter", on); el.addEventListener("mouseleave", off);
      el.addEventListener("focus", on); el.addEventListener("blur", off);
    });
  }

  /* ---------- live values ---------- */
  function readVar(input) {
    if (input.type === "checkbox") return input.checked;
    const v = input.value;
    return v !== "" && !isNaN(v) ? Number(v) : v;
  }
  function format(v, el) {
    if (typeof v !== "number") return String(v);
    const d = el.dataset.fixed;
    if (d !== undefined) return v.toFixed(Number(d));
    return Number.isInteger(v) ? v.toLocaleString("en") : v.toLocaleString("en", { maximumFractionDigits: 2 });
  }
  function recompute() {
    const names = Object.keys(vars), values = names.map((n) => vars[n]);
    $$("[data-expr]").forEach((el) => {
      try { el.textContent = format(new Function(...names, "return (" + el.dataset.expr + ");")(...values), el); }
      catch (e) { el.textContent = "?"; console.warn("explainer: data-expr failed:", el.dataset.expr, e); }
    });
    $$("[data-show-if]").forEach((el) => {
      try { el.hidden = !new Function(...names, "return (" + el.dataset.showIf + ");")(...values); } catch (e) { /* keep */ }
    });
    document.dispatchEvent(new CustomEvent("explainer:vars", { detail: { ...vars } }));
  }
  function liveValues() {
    const inputs = $$("[data-var]");
    if (!inputs.length) return;
    inputs.forEach((inp) => {
      vars[inp.dataset.var] = readVar(inp);
      if (inp.dataset.bound) return;
      inp.dataset.bound = "1";
      inp.addEventListener("input", () => { vars[inp.dataset.var] = readVar(inp); recompute(); });
    });
    recompute();
  }

  /* ---------- widgets ---------- */
  function runWidgets(name) {
    $$(name ? '[data-widget="' + name + '"]' : "[data-widget]").forEach((el) => {
      const fn = widgets[el.dataset.widget];
      if (!fn || el.dataset.widgetDone) return;
      el.dataset.widgetDone = "1";
      try { fn(el, { vars, set }); } catch (e) { console.error("explainer: widget " + el.dataset.widget, e); }
    });
  }
  function set(name, value) { vars[name] = value; $$('[data-var="' + name + '"]').forEach((i) => { i.value = value; }); recompute(); }

  /* ---------- code ---------- */
  function codeBlocks() {
    $$("pre").forEach((pre) => {
      if (pre.classList.contains("mermaid") || pre.querySelector(".copy") || pre.hasAttribute("data-nocopy")) return;
      const b = document.createElement("button");
      b.type = "button"; b.className = "copy"; b.textContent = "copy";
      b.onclick = () => {
        const text = (pre.querySelector("code") || pre).innerText;
        navigator.clipboard.writeText(text).then(() => { b.textContent = "copied"; setTimeout(() => (b.textContent = "copy"), 1200); },
          () => { const r = document.createRange(); r.selectNodeContents(pre.querySelector("code") || pre); getSelection().removeAllRanges(); getSelection().addRange(r); });
      };
      pre.appendChild(b);
    });
    if ($$('pre code[class*="language-"]').length && !window.hljs) {
      load(CDN.hljs).then(() => $$('pre code[class*="language-"]').forEach((c) => window.hljs.highlightElement(c))).catch(() => {});
    }
  }

  /* ---------- math ---------- */
  function math() {
    const text = document.body.textContent;
    const dollars = document.body.dataset.math === "dollars";
    if (!/\\\(|\\\[|\$\$/.test(text) && !(dollars && /\$[^$\s]/.test(text))) return;
    css(CDN.katexCss);
    load(CDN.katex).then(() => load(CDN.katexAuto)).then(() => {
      const delimiters = [
        { left: "$$", right: "$$", display: true }, { left: "\\[", right: "\\]", display: true },
        { left: "\\(", right: "\\)", display: false },
      ];
      if (dollars) delimiters.push({ left: "$", right: "$", display: false });
      window.renderMathInElement(document.body, { delimiters, ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code"], throwOnError: false });
    }).catch(() => {});
  }

  /* ---------- mermaid ---------- */
  function mermaid() {
    if (!$$(".mermaid").length) return;
    load(CDN.mermaid).then(() => {
      const dark = getComputedStyle(document.documentElement).colorScheme.includes("dark");
      window.mermaid.initialize({ startOnLoad: false, theme: dark ? "dark" : "neutral",
        fontFamily: getComputedStyle(document.body).fontFamily });
      window.mermaid.run({ querySelector: ".mermaid" });
    }).catch(() => {});
  }

  /* ---------- svg arrowheads ---------- */
  function arrows() {
    if (document.getElementById("arrow") || !document.querySelector('[marker-end*="#arrow"], [marker-start*="#arrow"]')) return;
    const holder = document.createElement("div");
    holder.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
      '<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
      '<path d="M0 0 L10 5 L0 10 L3 5 z" style="fill: var(--ink)"/></marker></defs></svg>';
    document.body.prepend(holder.firstChild);
  }

  /* code with no space in a table cell: a short one ("pytest", "ubuntu-latest") stays on one
     line, a long path may break only after a "/" (a <wbr>, so a copy gives the plain text) */
  function tableCode() {
    document.querySelectorAll("td code, th code").forEach((c) => {
      const t = c.textContent.trim();
      if (c.dataset.wrapped || c.children.length) return;
      c.dataset.wrapped = "1";
      if (/\s/.test(t)) {             // a command: it breaks only at its spaces
        c.innerHTML = "";
        t.split(/(\s+)/).forEach((part) => {
          if (/^\s+$/.test(part)) { c.appendChild(document.createTextNode(" ")); return; }
          const w = document.createElement("span");
          w.className = "nowrap"; w.textContent = part; c.appendChild(w);
        });
        return;
      }
      if (t.length <= 24 || !t.includes("/")) { c.classList.add("nowrap"); return; }
      c.classList.add("nowrap-parts");
      c.innerHTML = "";
      t.split(/(?<=\/)/).forEach((part, i) => {
        if (i) c.appendChild(document.createElement("wbr"));
        c.appendChild(document.createTextNode(part));
      });
    });
  }

  /* ---------- ask: select text, ask Claude (only when scripts/serve.py serves the page) ----------
     serve.py adds <meta name="explainer-ask" content="/ask"> and data-ask="k" on each block of <main>.
     From a file:// link there is no meta tag, so no button: the rest of the page works as before. */
  function ask() {
    const meta = document.querySelector('meta[name="explainer-ask"]');
    if (!meta || ask.done) return;
    ask.done = true;
    const urls = { ask: meta.content || "/ask", comment: (meta.content || "/ask").replace(/ask$/, "comment") };
    let btn = null, panel = null, sel = null, busy = false;
    const close = () => { if (btn) btn.remove(); btn = null; if (panel && !busy) { panel.remove(); panel = null; } };
    function place(el, rect) {
      document.body.appendChild(el);
      const w = el.offsetWidth, vw = document.documentElement.clientWidth;
      el.style.left = Math.max(8, Math.min(window.scrollX + rect.right - w / 2, window.scrollX + vw - w - 8)) + "px";
      el.style.top = (window.scrollY + rect.bottom + 8) + "px";
    }
    function read() {
      const s = getSelection();
      if (!s || s.isCollapsed || !s.rangeCount) return null;
      const text = s.toString().replace(/\s+/g, " ").trim();
      if (text.length < 2) return null;
      const r = s.getRangeAt(0);
      let node = r.commonAncestorContainer;
      if (node.nodeType !== 1) node = node.parentElement;
      if (!node || node.closest(".ask-panel, .popover, pre, input, textarea, aside.comment")) return null;
      const anchor = node.closest("[data-ask]");
      if (!anchor) return null;
      let section = "";
      $$("main h2, main h3").forEach((h) => { if (h.compareDocumentPosition(anchor) & Node.DOCUMENT_POSITION_FOLLOWING || h.contains(anchor)) section = h.textContent.trim(); });
      const rects = r.getClientRects();
      return { text, anchor: anchor.dataset.ask, sig: anchor.dataset.askSig || "", section, rect: rects[rects.length - 1] || r.getBoundingClientRect() };
    }
    function showButton() {
      if (busy || panel) return;
      if (btn) { btn.remove(); btn = null; }
      sel = read();
      if (!sel) return;
      btn = document.createElement("div");
      btn.className = "ask-btn";
      [["ask", "Ask", "Ask Claude about the selected text"], ["comment", "Comment", "Add a note for later. Claude does not answer it now"]].forEach(([mode, label, title]) => {
        const b = document.createElement("button");
        b.type = "button"; b.textContent = label; b.title = title; b.dataset.mode = mode;
        b.addEventListener("mousedown", (e) => e.preventDefault());   // keep the selection
        b.addEventListener("click", () => openPanel(mode));
        btn.appendChild(b);
      });
      place(btn, sel.rect);
    }
    function openPanel(mode) {
      const rect = sel.rect, isComment = mode === "comment";
      if (btn) { btn.remove(); btn = null; }
      panel = document.createElement("div");
      panel.className = "ask-panel" + (isComment ? " comment-mode" : "");
      panel.innerHTML = '<div class="ask-sel"></div><textarea rows="3"></textarea>' +
        '<div class="ask-row"><span class="ask-status"></span><button type="button" class="ask-cancel">Cancel</button><button type="button" class="ask-go"></button></div>';
      panel.querySelector("textarea").placeholder = isComment ? "Type a note. An agent reads it later." : "Type a question about the selected text";
      panel.querySelector(".ask-go").textContent = isComment ? "Save" : "Ask";
      panel.querySelector(".ask-sel").textContent = "“" + (sel.text.length > 160 ? sel.text.slice(0, 157) + "…" : sel.text) + "”";
      place(panel, rect);
      const ta = panel.querySelector("textarea"), status = panel.querySelector(".ask-status"), go = panel.querySelector(".ask-go");
      ta.focus();
      panel.querySelector(".ask-cancel").onclick = () => { busy = false; close(); };
      ta.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); }
        if (e.key === "Escape" && !busy) close();
      });
      go.onclick = submit;
      function submit() {
        const q = ta.value.trim();
        if (!q || busy) return;
        busy = true; ta.disabled = true; go.disabled = true;
        panel.classList.remove("error"); panel.classList.add("thinking");
        const t0 = Date.now();
        const tick = () => { status.textContent = isComment ? "Saving…" : "Claude is thinking… " + Math.round((Date.now() - t0) / 1000) + " s"; };
        tick();
        const timer = setInterval(tick, 1000);
        const body = isComment ? { note: q, selected: sel.text, anchor: sel.anchor, sig: sel.sig }
                               : { question: q, selected: sel.text, anchor: sel.anchor, sig: sel.sig, section: sel.section };
        fetch(urls[mode], { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
          .then((res) => res.json().catch(() => ({ error: "The server sent no answer (HTTP " + res.status + ")." })).then((j) => ({ ok: res.ok, j })))
          .then(({ ok, j }) => {
            if (!ok || j.error) throw new Error(j.error || "The request failed.");
            status.textContent = "Done. The page reloads.";
            history.replaceState(null, "", "#" + j.id);
            location.reload();
          })
          .catch((e) => {
            clearInterval(timer);
            busy = false; ta.disabled = false; go.disabled = false;
            panel.classList.remove("thinking"); panel.classList.add("error");
            status.textContent = /Failed to fetch|NetworkError|Load failed/.test(e.message)
              ? "No connection to serve.py. Start it again, then reload the page." : e.message;
          });
      }
    }
    document.addEventListener("mouseup", (e) => { if (!e.target.closest(".ask-btn, .ask-panel")) setTimeout(showButton, 10); });
    document.addEventListener("keyup", (e) => { if (e.shiftKey && !e.target.closest(".ask-panel")) showButton(); });
    document.addEventListener("mousedown", (e) => { if (!e.target.closest(".ask-btn, .ask-panel")) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    const h = location.hash.slice(1);
    const fresh = /^(ans|cmt)-/.test(h) && document.getElementById(h);
    if (fresh) fresh.classList.add("flash");
  }

  /* ---------- reader comments: <aside class="comment"> from serve.py ----------
     Each open comment lights its quote in the block it follows (or in its <li>). A hover on the
     light shows the note, a click goes to it. This works from a file:// link too. */
  function commentMarks() {
    $$("aside.comment").forEach((c) => {
      if (c.dataset.marked) return;
      c.dataset.marked = "1";
      const q = c.querySelector(".comment-quote");
      const state = c.dataset.state || "open";
      const head = document.createElement("div");
      head.className = "comment-head";
      head.textContent = (state === "resolved" ? "Resolved comment" : "Comment") + (c.dataset.date ? " · " + c.dataset.date : "");
      c.prepend(head);
      if (!q || state !== "open") return;
      let block = c.parentElement.matches("li, dd") ? c.parentElement : c.previousElementSibling;
      while (block && block.matches("aside")) block = block.previousElementSibling;
      if (block && block.classList.contains("stepper-wrap")) block = block.querySelector("ol");
      const quote = q.textContent.replace(/\s+/g, " ").trim();
      if (!block || !quote) return;
      // the visible text of the block, each run of spaces as one space, with a map back to the text nodes
      const map = [];
      let flat = "";
      const walk = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => n.parentElement.closest("aside, svg, script, style, .env-head, .cap-label") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
      for (let n; (n = walk.nextNode());) {
        for (let i = 0; i < n.data.length; i++) {
          const ch = /\s/.test(n.data[i]) ? " " : n.data[i];
          if (ch === " " && flat.endsWith(" ")) continue;
          flat += ch; map.push([n, i]);
        }
      }
      const at = flat.indexOf(quote);
      if (at < 0) return;
      const parts = new Map();   // text node → [first, last] character of the quote in it
      for (let k = at; k < at + quote.length; k++) {
        const [n, i] = map[k];
        const p = parts.get(n) || [i, i];
        p[1] = i; parts.set(n, p);
      }
      const note = (c.querySelector(".comment-note") || {}).textContent || "";
      parts.forEach(([a, b], n) => {
        const r = document.createRange();
        r.setStart(n, a); r.setEnd(n, b + 1);
        const m = document.createElement("mark");
        m.className = "comment-hl"; m.dataset.cmt = c.id; m.title = "Comment: " + note;
        try { r.surroundContents(m); } catch (e) { return; }
        m.addEventListener("mouseenter", () => c.classList.add("comment-on"));
        m.addEventListener("mouseleave", () => c.classList.remove("comment-on"));
        m.addEventListener("click", () => { c.scrollIntoView({ block: "nearest", behavior: "smooth" }); c.classList.remove("flash"); void c.offsetWidth; c.classList.add("flash"); });
      });
    });
  }

  /* ---------- go ---------- */
  function refresh() {
    numberHeadings(); numberEnvs(); numberFigures(); numberEquations(); fillRefs();
    toc(); citations(); footnotes(); glossary(); wikiWords(); tabs(); steppers(); highlights(); liveValues(); runWidgets();
    codeBlocks(); arrows(); tableCode(); commentMarks();
  }
  function init() {
    refresh(); themeToggle(); math(); mermaid(); ask();
    if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const t = document.getElementById(a.getAttribute("href").slice(1));
    if (t) { t.classList.remove("flash"); void t.offsetWidth; t.classList.add("flash"); }
  });

  window.Explainer = {
    refresh,                                     // run again after you add markup from your own script
    widget(name, fn) { widgets[name] = fn; if (document.readyState !== "loading") runWidgets(name); },
    set,                                         // Explainer.set("n", 5): change a live value
    vars,                                        // current live values (read only)
    load,                                        // load(url) → Promise: a library for your own widget
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
