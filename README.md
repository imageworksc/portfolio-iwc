# ImageWorks Creative — Portfolio

A clean, standalone implementation of the ImageWorks Creative **Portfolio** page,
built from the Claude Design source `Image Works Portfolio.dc.html`.

The original export was a Design-Compiler template (React runtime + `{{ }}` / `<sc-if>` / `<sc-for>`
templating). This repo reimplements it as plain, dependency-free **HTML + CSS + vanilla JS**.

## Structure

One file per language, and nothing crossing between them: no `<style>` block or
`style=` attribute in the markup, and no styling written from the script.

```
index.html          # the page: hero, filter, grid mount, closing band
css/
└── styles.css      # every rule — tokens, wash, hero, filter, cards, responsive
js/
├── works.js        # the work, written by tools/build_works.py — do not edit
└── app.js          # the filter and the progressive grid
works/              # one folder per project (below)
tools/
└── build_works.py  # reads works/ and writes js/works.js
assets/
└── logo.svg, footer-logo.png, map.png   # unreferenced since the nav and footer came out
```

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
the project's page in the
[individual-portfolio](https://github.com/imageworksc/individual-portfolio) site,
or a full URL; `order` is its place in its category, lowest first.

Then run

```bash
python3 tools/build_works.py
```

It writes `js/works.js`, versions every image and `works.js` itself by a hash
of its content (so a changed image is never served from a stale cache), and
names any folder it had to skip and why.

The one thing `app.js` sets on an element is a pair of custom properties holding
the filter fill's position and width. Those are measurements — they depend on the
rendered label widths, so they cannot be known ahead of time. What they *do* is
decided in the stylesheet.

`css/styles.css` and `js/app.js` are loaded with a `?v=` query. Pages serves both
the page and its assets with `Cache-Control: max-age=600`, and a browser can hold
one while it refetches the other; when markup and CSS change together, that
mismatch renders the page unstyled. Bump `?v=` with any change the two make in step.

## Features

- **Category filter** — a segmented control over `All work` / `Branding` / `Web` / `Social and Ads`, with a fill that slides to the chosen one.
- **Mixed "All work" grid** — a site, a piece of branding, a social piece, and round again.
- **Progressive grid** — nine cards on first paint, nine more each time the sentinel scrolls into view, each batch revealing on a stagger.
- **Still cards** — the image, and under it what the work is and whose; the whole card is the link, and on hover the image only zooms in a little. Video work shows a play badge.
- **Page wash** — three drifting washes of brand colour behind the top of the page, carried over from the branding page.
- **Closing band** — the branding page's CTA: its gradient, its static dot field, its 58px button.
- **Responsive** — 3 → 2 → 1 column grid; the filter tightens twice and scrolls sideways below that.

## Running

No build step. Open `index.html` in a browser, or serve the repo root:

```bash
python -m http.server 8000   # then visit http://localhost:8000
```

For GitHub Pages, deploy from the repository root — `index.html` is already there.
