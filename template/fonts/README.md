Fonts in this folder. Both licenses allow redistribution.

- Tinos-*.woff2: Tinos (Latin subset), a Times clone, used by the default NeurIPS-like style.
  Source: @fontsource/tinos 5.2.7 on jsDelivr. License: SIL Open Font License 1.1 (Google).
- LM-*.woff2: Latin Modern Roman, the LaTeX default font, used by `<body class="cm">`.
  Source: latex.css 1.11.0 on jsDelivr. License: GUST Font License.

Characters outside the Latin subset (Greek, Cyrillic, some Central European letters) fall
back to the next font in --font-serif.
