/* ImageWorks Creative — Portfolio
   Vanilla-JS reimplementation of the Design Compiler logic in
   "Image Works Portfolio.dc.html" (the filter state machine and the grid).

   Read top to bottom; each part only needs the one above it:

     ROOT          where the page's files live, wherever the page is shown
     DATA          the work, read from js/works.js (tools/build_works.py)
     CARD SETS     the work as cards, lane by lane, and mixed for "all"
     CATEGORIES    the four filters and their marks
     CARD / SHELL  the markup for a card and for the section around the grid
     PROGRESSIVE   filling the grid in batches as the sentinel comes into view
     SECTIONS      rendering the shell for the chosen filter
     FILTER        building the segmented control, and placing its fill
     BOOT

   No styling is written from here. The two properties set on an element are
   measurements — where the filter's fill goes and how wide it is — and what
   they do is decided in css/styles.css. State is classes (is-on, is-live,
   is-measured, is-revealing, is-entering, is-done).

   An IIFE rather than a module, so index.html also opens over file://. */
(function () {
  "use strict";

  /* ---------- root ----------
     The page is also pasted into a Drupal field on another domain, where a
     relative path would point at that site. The work's image paths are
     relative to the repository root, so they are resolved against the
     address this script was loaded from (it lives in js/). */
  const SCRIPT = document.currentScript && document.currentScript.src;
  const ROOT = new URL("..", SCRIPT || window.location.href);
  function fromRoot(path) { return new URL(path, ROOT).href; }

  /* ---------- data ----------
     js/works.js is written by tools/build_works.py from the works/ tree:
     one folder per project, under its category and subcategory. */
  const WORKS = window.IWC_WORKS || [];

  /* ---------- card sets ---------- */
  // Each card leads with what the work is; whose it is sits under it.
  function toCard(w) {
    return { title: w.type, sub: w.client, url: w.url, image: fromRoot(w.thumb), play: false };
  }
  function lane(category) {
    return WORKS.filter(function (w) { return w.category === category; }).map(toCard);
  }
  const LANES = {
    web: lane("web"),
    branding: lane("branding"),
    social: lane("social")
  };

  // "All work" mixes the lanes: a site, a piece of branding, a social piece,
  // and round again, until each list runs out.
  const allCards = [];
  const sets = [LANES.web, LANES.branding, LANES.social];
  const longest = Math.max.apply(null, sets.map(function (s) { return s.length; }));
  for (let i = 0; i < longest; i++) {
    sets.forEach(function (s) { if (s[i]) allCards.push(s[i]); });
  }

  /* ---------- categories ----------
     One mark each, all drawn on the same 24px grid at the same weight: the
     grid of panes, the palette, the screen, and a megaphone for the work that
     runs in a feed or a paid placement. */
  function catIcon(body) {
    return '<svg class="pf-seg__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true">' + body + '</svg>';
  }
  const CATS = [
    { id: "all", label: "All work", icon: catIcon(
      '<rect x="3" y="3" width="7" height="7" rx="1.5"></rect>' +
      '<rect x="14" y="3" width="7" height="7" rx="1.5"></rect>' +
      '<rect x="3" y="14" width="7" height="7" rx="1.5"></rect>' +
      '<rect x="14" y="14" width="7" height="7" rx="1.5"></rect>') },
    { id: "branding", label: "Branding", icon: catIcon(
      '<path d="M12 21a9 9 0 1 1 0-18c4.97 0 9 3.58 9 8 0 2.5-2 3.5-3.5 3.5H15a2 2 0 0 0-1.5 3.3A1.5 1.5 0 0 1 12 21z"></path>' +
      '<circle cx="7.5" cy="10.5" r="1"></circle>' +
      '<circle cx="12" cy="7.5" r="1"></circle>' +
      '<circle cx="16.5" cy="10.5" r="1"></circle>') },
    { id: "web", label: "Web", icon: catIcon(
      '<rect x="2.5" y="4" width="19" height="14" rx="2"></rect>' +
      '<path d="M8 21h8M12 18v3"></path>') },
    { id: "social", label: "Social and Ads", icon: catIcon(
      '<path d="M15 4.5 7 9.5H4.5A1.5 1.5 0 0 0 3 11v2a1.5 1.5 0 0 0 1.5 1.5H7l8 5z"></path>' +
      '<path d="M18.5 9.2a4.2 4.2 0 0 1 0 5.6"></path>') }
  ];

  const state = { filter: "all" };

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  /* ---------- card / shell ---------- */
  const PLAY = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#143c66" aria-hidden="true"><path d="M7 4v16l13-8z"></path></svg>';

  function cardHTML(card) {
    const label = card.title + (card.sub ? " – " + card.sub : "");
    return '' +
      '<a class="pf-card" href="' + esc(card.url || "#") + '">' +
        '<div class="pf-card__img">' +
          '<img src="' + esc(card.image) + '" alt="' + esc(label) + '" loading="lazy">' +
          (card.play ? '<div class="pf-card__play">' + PLAY + '</div>' : '') +
        '</div>' +
        '<div class="pf-card__title">' + esc(card.title) + '</div>' +
        (card.sub ? '<div class="pf-card__sub">' + esc(card.sub) + '</div>' : '') +
      '</a>';
  }

  // The shell every tab renders: the grid fills progressively, and the fade
  // over its foot says there is more below.
  function shellHTML() {
    return '<section class="pf-section is-entering"><div class="pf-wrap">' +
             '<div class="pf-works">' +
               '<div class="pf-grid"></div>' +
               '<div class="pf-fade" data-fade></div>' +
               '<div class="pf-sentinel" data-sentinel></div>' +
             '</div>' +
           '</div></section>';
  }

  /* ---------- progressive ---------- */
  const WORKS_INITIAL = 9;  // cards on first paint (three rows)
  const WORKS_STEP = 9;     // cards per batch — the stylesheet's stagger counts in nines
  let moreObserver = null;  // watches the sentinel; torn down between renders

  function fill(host, cards) {
    if (moreObserver) { moreObserver.disconnect(); moreObserver = null; }
    const grid = host.querySelector(".pf-grid");
    const fade = host.querySelector("[data-fade]");
    const sentinel = host.querySelector("[data-sentinel]");
    const tmp = document.createElement("div");
    let shown = 0;

    function appendBatch(n) {
      const end = Math.min(shown + n, cards.length);
      for (let i = shown; i < end; i++) {
        tmp.innerHTML = cardHTML(cards[i]);
        const el = tmp.firstChild;
        el.classList.add("is-revealing");
        el.addEventListener("animationend", function () { el.classList.remove("is-revealing"); }, { once: true });
        grid.appendChild(el);
      }
      shown = end;
      if (shown >= cards.length) {
        fade.classList.add("is-done");
        if (moreObserver) { moreObserver.disconnect(); moreObserver = null; }
      }
    }

    appendBatch(WORKS_INITIAL);
    if (shown >= cards.length) return;
    if (!("IntersectionObserver" in window)) { appendBatch(cards.length); return; }
    moreObserver = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) appendBatch(WORKS_STEP);
    }, { rootMargin: "0px 0px 200px 0px" });
    moreObserver.observe(sentinel);
  }

  /* ---------- sections ---------- */
  function render() {
    const host = document.getElementById("pf-sections");
    if (!host) return;
    host.innerHTML = shellHTML();
    fill(host, state.filter === "all" ? allCards : LANES[state.filter]);
  }

  /* ---------- filter: a segmented control ----------
     Built once and then only re-marked, so the fill slides from one segment
     to the next instead of being redrawn in place. */
  let segEl = null;
  let segBtns = [];

  function buildFilter() {
    const row = document.getElementById("pf-filter-row");
    if (!row) return;

    row.innerHTML =
      '<div class="pf-seg" role="group" aria-label="Filter work by category">' +
        '<span class="pf-seg__fill" aria-hidden="true"></span>' +
        CATS.map(function (c) {
          return '<button type="button" class="pf-seg__btn" data-cat="' + c.id + '">' +
            c.icon + '<span>' + esc(c.label) + '</span></button>';
        }).join("") +
      '</div>';

    segEl = row.querySelector(".pf-seg");
    segBtns = Array.from(row.querySelectorAll(".pf-seg__btn"));

    segBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = btn.getAttribute("data-cat");
        if (id === state.filter) return;
        state.filter = id;
        markFilter();
        render();
      });
    });

    markFilter();
    window.addEventListener("resize", moveFill, { passive: true });

    // The labels are set in a web font, and the first measurement happens
    // before it lands. Watching the segments catches the reflow when it does;
    // document.fonts.ready can resolve before the face is even requested.
    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(moveFill);
      ro.observe(segEl);
      segBtns.forEach(function (b) { ro.observe(b); });
    } else if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(moveFill);
    }
  }

  function markFilter() {
    segBtns.forEach(function (btn) {
      const on = btn.getAttribute("data-cat") === state.filter;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    moveFill();
  }

  // The fill is laid over the chosen segment from measurement: the labels are
  // different lengths, so no stylesheet can know where it belongs.
  function moveFill() {
    if (!segEl) return;
    const on = segEl.querySelector(".pf-seg__btn.is-on");
    if (!on) return;
    segEl.style.setProperty("--pf-fill-x", on.offsetLeft + "px");
    segEl.style.setProperty("--pf-fill-w", on.offsetWidth + "px");
    segEl.classList.add("is-measured");
    // Sliding starts a frame after the first placement, so the control arrives
    // already formed instead of growing out of its left edge.
    if (!segEl.classList.contains("is-live")) {
      requestAnimationFrame(function () { segEl.classList.add("is-live"); });
    }
  }

  /* ---------- boot ---------- */
  function boot() {
    buildFilter();
    render();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
