# The Stall workshop

A kit for designing a look (or a decoration) for [Stall](../README.md) and
seeing it on every screen the app paints, on your own machine, before you
send it in.

A **look** is what a seller picks for their whole stall: palette, type,
shape, and a stylesheet that dresses the app's screens. A **decoration** is
an object a stall can wear inside one look — bunting along the top, rain
behind the page, a mood that moves the palette.

**The workshop is not open for submissions yet.** The kit is here so you can
try it and see how a look is built; this page will say when looks and
decorations can be sent in.

Everything below runs offline after one `pnpm install` (Node, pnpm and
Google Chrome or Chromium on your machine). Nothing in the kit reaches the
network: the kit's server only lets a page load from itself, so token icons
show as letters and the app makes no chain or price requests, and the
headless browser that takes screenshots and runs the measurements has every
outside host blocked.

## The commands

| Command | What it does |
|---|---|
| `pnpm workshop:start modern` (or `neo`, `rural`) | Copies one of Stall's looks into `workshop/` as your starting point: its stylesheet re-scoped to `.t-workshop` and its row as `look.json`. **Start here** — the untouched kit is a bare skeleton: it passes the probe, but it is Stall's plain base with nothing of a look on it. Refuses to write over a stylesheet with a rule in it (besides the one that names the sheet), or a `look.json` you have changed. |
| `pnpm workshop` | Builds the app with your look and serves the showroom: every screen, your look, your moods and decorations, with a timeline to pause animations. Prints the address to open. |
| `pnpm workshop:shots` | Screenshots every screen × bare / every decoration worn / each mood, alone and with every decoration × the widths Stall measures (390, 1280, and the wall and stream sizes), plus a contact sheet at `.workshop-dist/shots-out/index.html`. Prints the count before it starts. |
| `pnpm workshop:probe` | Runs Stall's layout probe on your look alone — the same rules Stall's own looks pass before they ship, in one to two minutes. Red means a rule failed; the message names the screen, the element and the rule. |
| `pnpm workshop:lint` | A quick read of your stylesheet for the rules below that need no browser. |

## Your files

- `workshop/look.json` — the look as data: `label`; `base`, the Stall look
  it starts from (`modern`, `neo` or `rural`); `palette`, colours as
  `[r, g, b]`; `fontIndex`, one of the three font stacks; `softness`, the
  corner radius in px; `shape`, numbers only (lengths in px and two font
  weights); the two price ladders, `tierCeilings` and `overlayTierCeilings`;
  and your `moods` and `decorations` as rows. The kit validates it before
  every build and lists every problem at once. It is data, never code:
  Stall does not run code from a submission.
- `workshop/theme-workshop.css` — your stylesheet. Every rule sits under
  `.t-workshop`.
- `workshop/art/` — your pictures, as SVG files named in lower-case letters,
  digits and hyphens, referenced from your stylesheet as
  `url(art/<name>.svg)`. They are served from the same site as
  the app; nothing is inlined and nothing is fetched from elsewhere.

## What is yours to decide

Any colour, measurement, composition or texture in your stylesheet. A look
does not have to resemble Stall's looks or share their proportions. The only
things that bind are the structure of the stall and the rules that keep a
buyer safe, below.

## What binds

Each rule says who checks it: **the kit** (you will see it fail on your own
machine) or **Stall at intake** (checked when you send your look in, until
the kit learns it).

**The page is the app's.** Your look changes how the app's own markup is
painted; it never adds, removes or reorders content, and never changes what
a control does. *(The kit refuses the ways a stylesheet can print or
reorder text — `workshop:lint`: `content` only on `::before` and `::after`
and only `''`, `'// '` or `'◆'`; no counters, list markers, emphasis marks,
`attr()`, `quotes`, `::first-letter` or `::first-line`; a string nowhere
but `content`, a font's names and the grid templates; no bidi override. The
rest, Stall at intake.)*

**Money is never covered, cut or faded.** These are protected: the asked
price, the seller's own quoted price, the surcharge lines, the figure a
buyer pays, the line items and totals of a combined payment, the exchange
rate and converted-price lines, the amount on an Activity receipt, every QR
code, the buy and pay controls, the seller's address, and the bytes of a
record a seller is about to sign. Nothing may paint over them at any width,
push them past the edge of the screen, or leave them below 3:1 contrast
against what is actually painted behind them. *(The kit — `workshop:probe`
reads whether anything cuts or fades the prices and text here on every
screen and state it paints, and whether anything covers them on the first
screen there; and, at 390, 1280 and 1920 wide on the screens it samples,
what stands below the first screen, the codes, the contrast, and the digits
where a box is moved near a figure or a figure is broken; Stall checks the
rest at intake, such as a pointer's hover, a turned wall and a screen the
kit does not measure. And `workshop:lint` refuses the ways to paint text in
a colour the probe does not read: `-webkit-text-fill-color`,
`-webkit-text-stroke`, `background-clip: text`.)*

**A price is dressed as one piece.** When a long price is too wide for its
box, the app breaks it after its commas (`184,467,` / `440,737,` /
`095,516.15 XEC`). Style the price as a whole — its colour, face, size,
weight and the box around it are yours — but never one part of it apart
from the rest: every part keeps the price's own colour, opacity, face, size
and spacing, with no mask, clip, filter or transform of its own. A part
styled on its own could hide a digit while every other check stays green.
*(The kit — `workshop:probe`, on the screens and states it paints; Stall at
intake for the rest, such as a pointer's hover, a turned wall and a screen
the kit does not measure.)*

**The whole price is never dressed to misread:** no clip, mask, filter,
fade, shrink, turn, line through it, far shadow, ground in its own colour or
spacing that makes its digits touch, and a box around it may tilt up to 10°
and take any shape only clear of its digits. *(The kit — `workshop:probe`, on
the screens and states it paints; Stall at intake for the rest, such as a
pointer's hover, a turned wall and a screen the kit does not measure.)*

**QR codes stay black on white, with their quiet margin.** Only the box
around a code may take your look. *(The kit — `workshop:probe` catches
most of what could cover a code on the screens and states it paints, and
reads a code's colours, and on the screens it samples its margin and
modules; Stall checks the rest at intake.)*

**No page scrolls sideways, and no words run under a control or past the
edge of their box.** *(The kit.)*

**No positioned `::before` or `::after`.** An absolutely positioned
pseudo-element has no box the probe can measure, so it is refused outright;
decorations are real elements or background paint. *(The kit.)*

**Motion comes from a menu, and stops when asked.** A decoration may move
with one of: `sway`, `drift`, `spin`, `crawl`, `breathe`, `fall`. Every
moving thing is stilled under `prefers-reduced-motion`, in a block that is
the **last rule of your stylesheet**. *(The kit checks the still state and
the last-rule position.)* Nothing flashes more than three times in any
second. *(The kit — `workshop:lint` counts every keyframe at every duration
a rule runs it for, Stall's own included, and refuses a scroll-driven
animation, which no duration bounds.)* Motion outside the menu is not
accepted. *(Stall at intake.)*

**Type.** Pick one of three stacks for the look: a sans (Inter), a
monospace (JetBrains Mono) or a serif (the face Rural wears). Stall serves
all three itself, so a look reads the same on every phone and computer and
the kit measures what visitors see. No new font files in your sheet. *(The
kit — `workshop:lint`.)* A look that needs a face of its own — a licensed
font with its licence beside it — gets it from Stall when the look is
accepted, never from the kit's sheet.
Text a reader is given is never smaller than 11 px — Stall's small-text
scale is 11 px for labels and 11.5 px for fine print — and every control
keeps a 44 px touch target. *(The kit — `workshop:probe` fails any text
under 11 px outside an `aria-hidden` part, on every screen it paints; the
fine-print step and the touch targets, Stall at intake.)*

**Nothing loads from anywhere else.** No `@import`, no `@font-face`, no
`url(data:…)`, no `url()` to another site or to an absolute path — art is
referenced as `url(art/<name>.svg)`, a file in `workshop/art/` whose name is
lower-case letters, digits and hyphens. *(The kit — `workshop:lint`.)*

**Plain CSS, painted alike in every browser and on every stall.** Every
selector under `.t-workshop`; at-rules limited to `@keyframes` and `@media`
on one of the conditions the probe measures — `(max-width: 679.98px)`,
`(min-width: 680px)`, `(prefers-reduced-motion: reduce)`; no nested rules;
no escapes outside strings; no `!important`; no `position: fixed` or
`sticky`; a prefixed property only beside its unprefixed twin at the same
value (the `-webkit-line-clamp` idiom excepted, which every engine reads),
and no engine-only selector; attribute selectors only on the state
attributes the app sets, by their exact value — never on a link, a picture,
a label or anything that carries a token or an address. *(The kit —
`workshop:lint`.)*

**No anchor positioning.** A box placed against an anchor follows it
wherever it moves, so a sheet that names one (`anchor-name`) is refused.
*(The kit — `workshop:probe`.)*

**Keyframes are named `wk-…`**, so they never collide with Stall's own.
*(The kit.)*

**Your stylesheet names itself**, once: the rule
`.t-workshop { --look-sheet: t-workshop; }`, which the kit's skeleton and
every starter already carry. It paints nothing; it is how the probe knows
your sheet is loaded on what it measures. *(The kit — `workshop:lint` reads
the rule, `workshop:probe` reads it on every stall it paints.)*

## Moods

A mood moves the palette: background, surface, text, muted, accent,
second accent, shade. It must move far enough for a buyer to
see it. Stall measures that in CIEDE2000 (ΔE00) twice. In `look.json`, it
compares your look's own `bg` and `surface` with the mood's. On the page, it
compares the `background-color` of the stall and of its first card, bare
against the mood (a colour that is not opaque is skipped). Each time, at
least one of the two must move by 5 or more; `pnpm workshop:probe` checks
it. A mood may also name one class (`cls` in its row), starting with
`att-` like a decoration's: while the mood is worn, Stall puts that class
on the stall beside your look's own, so rules written as
`.t-workshop.att-…` can change more than colour under that mood. The class
is your look's own: no other row of your look and no decoration Stall
ships may use it, and it never reaches the stream overlay, which takes a
mood's colours only. Without a class, anything that must change with a
mood is written in the look's colour tokens (`var(--s-…)`).
*(The kit.)*

A rule under a mood's class is held like a decoration's rule: it lays no
ground under text — no background, border, outline or box-shadow behind
words — and puts no mark under a glyph (a shadow, a stroke, an underline)
beyond the thin outline a decoration may give a line. It also stands
beside your look's class in one compound (`.t-workshop.att-…`), never
inside `:is()`, `:not()` or another functional pseudo-class, and never
beside a decoration's class: a mood does not re-dress a decoration.
*(Stall at intake.)*

## Decorations

A decoration is a row in `look.json` and a rule in your stylesheet:

- **A slot** — where it lives: `fringe` (along the top), `crest` (under the
  seller's name), `badge` (on the sign, in flow or at a corner), `yard` (a
  band above or below the sign), `trim` (behind the whole page), or `mood`.
  One decoration per slot is worn at a time.
- **A place** — the words a seller reads for that slot in your look ("along
  the awning", "behind the page").
- **A class** starting with `att-`, and whether it paints as a **node** (a
  real element the probe measures — anything with a box or that moves) or on
  the **root** (paint that cannot leave the element it sits on: rays, rain,
  a band).
- **Sizes stated in terms of `--s-decor-scale`**, so the same decoration
  works on a phone and on a shop's wall screen at twice the size.

Colours for root paint come from the look's tokens, so a mood carries them.
An object's own drawing may keep its own colours.

**SVG files** are re-written at intake through an allow-list: `path`,
`rect`, `circle`, `ellipse`, `polygon`, `polyline`, `line`, `g`, `defs`,
`use`, `clipPath`, `mask`, `linearGradient`, `radialGradient`, `stop`,
`filter` and the `fe…` primitives `feGaussianBlur`, `feColorMatrix`,
`feTurbulence`, `feMorphology`, `feComposite`, `feDisplacementMap`, their
geometry, paint and filter attributes, and references to ids inside the
same file only. Anything else is removed: scripts, styles, text, images,
links, animation elements, event attributes and outside references. Draw
text as paths.

## Sending it in

Two ways to reach the owner, whichever suits you:

- **GitHub** — open a discussion in this repository's **Workshop** category.
- **Telegram** — [@Tuannato](https://t.me/Tuannato).

Start with one line on the look's scene and up to three reference pictures.
**Do not open a pull request here** — this repository is public. If Stall
wants to go ahead, you will be asked to share a private repository with the
owner's GitHub account (or send a zip) holding `workshop/`, your shots, and
a one-page note on what the look is.

Stall is only ever reached through the two accounts above. Nobody working on
Stall will ask you for a seed phrase, a private key, or a payment to review
your work — anyone who does is not us.

## What happens next

1. An agreement: the licence (you keep your copyright; Stall receives a
   non-exclusive licence to ship and maintain the look), credit, and the
   money terms.
2. Intake: an automatic check of the package — shape, sizes, every SVG
   through the allow-list, every string legible, the probe and the shots.
3. A dry run and a ledger: every place where what you designed and what can
   ship differ, with the rule behind it. A rule that refuses a safe design
   is treated as Stall's defect to fix, not yours.
4. The port: Stall writes the shipped stylesheet from your design under its
   own tests, and you sign off on the result from the same shots.
5. Release.

Intake, the dry run and the port are carried out with AI agents working
under Stall's review, so your files are processed that way.

## Licence

The kit is part of Stall and under the same MIT License as the rest of this
repository. A look or decoration you send is covered by its own agreement,
not by this licence.

Anyone reading a public fork will take every file in it to be under its MIT
LICENSE; keep a look you mean to send out of any public repository.
