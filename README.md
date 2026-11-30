# ImageWorks Creative — Portfolio

The ImageWorks Creative **Portfolio** page: a filter over the work and a grid of
cards, each opening the project's page in the
[individual-portfolio](https://github.com/imageworksc/individual-portfolio) site.
Built from the Claude Design source `Image Works Portfolio.dc.html` as plain,
dependency-free HTML, CSS and vanilla JS.

Staging (GitHub Pages): https://imageworksc.github.io/portfolio-iwc/

## Structure

One file per language: no `<style>` block or `style=` attribute in the markup,
and no styling written from the script.

```
index.html          # the page, inside a stand-in of the Drupal field
css/styles.css      # every rule: Drupal, tokens, wash, hero, filter, cards, large screens
js/works.js         # the work, written by tools/build_works.py — do not edit
js/app.js           # the filter and the progressive grid
works/              # one folder per project (below)
tools/build_works.py  # reads works/ and writes js/works.js
```

The one thing `app.js` sets on an element is a pair of custom properties holding
the filter fill's position and width — measurements of the rendered labels,
which cannot be known ahead of time. State is classes (`is-on`, `is-live`,
`is-measured`, `is-revealing`, `is-entering`, `is-done`).

## Adding work

Every project is a folder, and the grid is built from the folders — nothing is
typed into the code:

```
works/<category>/<subcategory>/<client>/
├── project.json
└── thumbnail/
    ├── <client>-<type>.jpg         # the main image, as large as there is
    └── <client>-<type>-thumb.jpg   # the card, 4:3 (1200 × 900)
```

- **category** — `branding`, `web` or `social`: the filter the work shows under.
- **subcategory** — what kind of work it is: `logos`, `brochures-and-print`,
  `signage-and-wall-art`, `homepage`, `subpages`, `landing-pages`, `apps`,
  `other`, `social-media`…
- **client** — the client's name in lower case with dashes; it is in the image
  names too.

```json
{ "type": "Homepage", "client": "Casey Margenau", "page": "casey-margenau.html", "order": 4 }
```

`type` is the card's title (what the work is) and `client` its subtitle (whose
it is). Every social media or ad piece takes the type `Social media`. `page` is
the project's page in the individual-portfolio site, or a full URL; `order` is
its place in its category, lowest first.

Then run

```bash
python3 tools/build_works.py
```

It writes `js/works.js`, versions every image and `works.js` itself by a hash
of its content (so a changed image is never served from a stale cache), and
names any folder it had to skip and why.

## Running inside Drupal

The live page is pasted into the `field--name-field-html-code` field of the
imageworkscreative.com theme (Bootstrap 3 plus the theme's own CSS). These rules
keep it rendering the same there as on staging, as on the site's other landing
pages:

- **Paste only `<main id="pf-main">`**, with the font, the stylesheet and the two
  scripts, all from staging (take the current `?v=` values from `index.html`):

  ```html
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://imageworksc.github.io/portfolio-iwc/css/styles.css?v=…">
  <main id="pf-main" class="pf-scope html-wrapper">…</main>
  <script src="https://imageworksc.github.io/portfolio-iwc/js/works.js?v=…"></script>
  <script src="https://imageworksc.github.io/portfolio-iwc/js/app.js?v=…"></script>
  ```

  `app.js` resolves the card images against its own address, so they load from
  staging wherever the page is shown.
- **Everything of ours is prefixed `pf-`**: classes, ids, custom properties and
  keyframes. The theme styles `.btn`, `.lead`, `.wrap` and Bootstrap's
  `.hidden`, and defines `--navy`, `--green` and `--blue` on the field itself,
  so unprefixed names would be overridden. The tokens sit on `.pf-scope`.
- **Element rules are scoped with `:where(.pf-scope)`**. They reset the theme's
  `h1`–`h3`, `p`, list and link rules inside the page only and never reach the
  site's header and footer. `:where()` adds no specificity, so component classes
  still win without `!important`.
- **Sizes are in px.** The theme sets `html { font-size: 10px }`, so any `rem`
  would shrink. Media queries are in px too.
- **`#pf-main` clears floats** and carries `html-wrapper`, the theme's opt-out
  for its link and list rules. Never use `id="main"` or the class `section`: the
  theme caps them at 975–1000px.
- **Link colours are restated on hover and focus** (cards, button), so
  Bootstrap's `a:hover` can't recolour them; its focus ring shows for the
  keyboard only.
- **Overflow:** the theme hides the field's horizontal overflow, which would
  stop the sticky fade under the grid; `styles.css` switches it to
  `overflow-x: clip` only when the field holds `#pf-main`.
- **`body { margin: 0 }`** is staging only, scoped to `body:has(#pf-main)`.
- No inline width patches in the field. If one seems needed, the fix belongs in
  these files.

## Testing

Before handing off, test inside a copy of the live page with the theme CSS
loaded, at 390, 768, 1440, 1920 and 2560 wide, plus 3840 and 5120. Staging alone
won't show theme conflicts. Above 2200px the page scales up with `zoom` (1.25,
1.5, 1.85, 2.4 — the site's other landing pages use the same steps) so it keeps
its proportions on QHD, 4K and 5K displays.

Bump `?v=` on the stylesheet and `app.js` whenever they change; Pages serves
everything with `max-age=600`, and a browser holding one file while it
refetches the other would render the page unstyled. `works.js` is versioned by
the build script.

## Features

- **Category filter** — a segmented control over `All work` / `Branding` / `Web` / `Social and Ads`, with a fill that slides to the chosen one.
- **Mixed "All work" grid** — a site, a piece of branding, a social piece, and round again.
- **Progressive grid** — nine cards on first paint, nine more each time the sentinel scrolls into view, each batch revealing on a stagger.
- **Still cards** — the image, and under it what the work is and whose; the whole card is the link, and on hover the image only zooms in a little.
- **Wash** — three drifting washes of brand colour behind the top of the page, carried over from the branding page.
- **Closing band** — the branding page's CTA: its gradient, its static dot field, its 58px button, to Start a Project.
- **Responsive** — 3 → 2 → 1 column grid; the filter tightens twice and scrolls sideways below that.

## Running

No build step. Open `index.html` in a browser, or serve the repo root:

```bash
python3 -m http.server 8000   # then visit http://localhost:8000
```

GitHub Pages deploys from the repository root.
