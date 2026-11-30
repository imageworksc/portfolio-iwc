/* ImageWorks Creative — Portfolio
   Vanilla-JS reimplementation of the Design Compiler logic in
   "Image Works Portfolio.dc.html" (the filter state machine and the grid).

   Read top to bottom; each part only needs the one above it:

     DATA          the work, lane by lane, one page per project
     CARD SETS     those turned into card objects, and mixed for "all"
     SVG           the two marks that go inside a card
     CATEGORIES    the four filters and their marks
     STATE         one field: which filter is showing
     CARD / SHELL  the markup for a card and for the section around the grid
     PROGRESSIVE   filling the grid in batches as the sentinel comes into view
     SECTIONS      rendering the shell for the chosen filter
     FILTER        building the segmented control, and placing its fill
     BOOT

   No styling is written from here. The two properties app.js does set on an
   element are measurements — where the filter's fill goes and how wide it is,
   which depend on rendered label widths and cannot be known ahead of time.
   What those numbers do is decided in css/styles.css.

   ES2015 bindings throughout: const unless a name is genuinely reassigned,
   which is only the loop counters and a handful of pieces of mutable state.
   The file stays wrapped in an IIFE rather than becoming a module — a module
   would not load over file://, and opening index.html directly is how the
   README says to run this. */
(function () {
  "use strict";

  /* ---------- data ---------- */
  // The work: one page per project, served from the individual-portfolio
  // repo. Title, line, the page, and its card image. Each list is in the
  // order the pages' own "Next project" links walk them.
  const PROJECT_PAGES = "https://imageworksc.github.io/individual-portfolio/";
  // Each card is labelled by what the work is, then whose: "Homepage – Client".
  const webProjects = [
    ["Homepage – Crown Point Construction", "Homepage for a St. Petersburg general contractor.", "option-9.html", "assets/works/crown-point.jpg?v=4"],
    ["Homepage – Atlantic Sun Control", "Homepage for a window film installer.", "atlantic-sun-control.html", "assets/works/atlantic-sun-control.jpg?v=4"],
    ["Webpages – Silk Vision", "Ziplyft and entropion pages for an eye surgery center.", "silk-vision.html", "assets/works/silk-vision.jpg?v=4"],
    ["Homepage – Casey Margenau", "Homepage for a luxury real estate agent.", "casey-margenau.html", "assets/works/casey-margenau.jpg?v=4"],
    ["Homepage – Mason Dixon", "Homepage for an animal emergency hospital.", "mason-dixon.html", "assets/works/mason-dixon.jpg?v=4"],
    ["Homepage – Highbrow Magazine", "Homepage for an arts and culture magazine.", "highbrow-magazine.html", "assets/works/highbrow-magazine.jpg?v=4"],
    ["Homepage – Barr Group", "Homepage for an expert witness firm.", "barr-group.html", "assets/works/barr-group.jpg?v=4"],
    ["Homepage – WSSA", "Homepage for the Wine & Spirits Shippers Association.", "wssa.html", "assets/works/wssa.jpg?v=4"],
    ["Homepage – St. Michael’s", "Homepage for a back office services firm.", "st-michaels.html", "assets/works/st-michaels.jpg?v=4"]
  ];
  const brandProjects = [
    ["Logo – Crown Point Construction", "Logo redesign for a St. Petersburg general contractor.", "crown-point-logo.html", "assets/works/crown-point-logo.jpg"],
    ["Logo – Silk Vision", "Logo and palette for an eye surgery center.", "silk-vision-logo.html", "assets/works/silk-vision-logo.jpg"],
    ["Logo – WSSA", "Logo and palette for the Wine & Spirits Shippers Association.", "wssa-logo.html", "assets/works/wssa-logo.jpg"],
    ["Ads – Silk Vision", "Spanish-language social ad campaign, three layouts.", "silk-vision-ads.html", "assets/works/silk-vision-ads.jpg"],
    ["Logo – Atlantic Sun Control", "Logo redesign for a window film installer, with its animation.", "asc-logo.html", "assets/works/asc-logo.jpg"],
    ["Logo & badge – KMI", "Logo and certification badge for a knowledge management institute.", "kmi-logo.html", "assets/works/kmi-logo.jpg"],
    ["Brochure – Boneal", "Make. Manage. Move.", "boneal-brochure.html", "assets/works/boneal-brochure.jpg"],
    ["Brochure – BonEDGE", "Take command of your supply chain.", "bonedge-brochure.html", "assets/works/boneal-bonedge-brochure.jpg"],
    ["Wall graphic – Boneal", "Office wall graphic: complex problems, integration, aerospace & defense.", "boneal-wall-graphic.html", "assets/works/boneal-wall-graphic.jpg"],
    ["Business cards – GovDataHosting", "Business cards and service icons for a FedRAMP cloud host.", "govdatahosting-business-cards.html", "assets/works/govdatahosting-business-cards.webp"],
    ["Brochure – Silk Vision", "LASIK tri-fold brochure for an eye surgery center.", "silk-vision-brochure.html", "assets/works/silk-vision-lasik-brochure.jpg"]
  ];
  const socialProjects = [
    ["Social media – Ziplyft", "Instagram carousels and posts for Silk Vision's Ziplyft launch.", "ziplyft-social.html", "assets/works/ziplyft-social.jpg?v=2"]
  ];

  /* ---------- card sets ---------- */
  function projectCard(p) {
    return { title: p[0], desc: p[1], url: PROJECT_PAGES + p[2], image: p[3], play: false, cta: "View project" };
  }
  const webCardsAll = webProjects.map(projectCard);
  const brandPageCards = brandProjects.map(projectCard);
  const brandingCardsAll = brandPageCards;
  const socialPageCards = socialProjects.map(projectCard);
  // the Silk Vision ads are social ads too, so the Social and Ads tab shows
  // the same card; "All work" lists it once, with the branding
  // Social entries share one label, "Social media", whatever the piece; the
  // Silk Vision ads show here under it as well as under branding as ads
  const socialCardsAll = socialPageCards.concat(brandPageCards.filter(function (c) {
    return c.url.indexOf("silk-vision-ads") > -1;
  }).map(function (c) {
    return Object.assign({}, c, { title: "Social media – Silk Vision" });
  }));

  // "All work" mixes the lanes: a site, a piece of branding, a social piece,
  // and round again, until each list runs out.
  const allCards = [];
  const sets = [webCardsAll, brandingCardsAll, socialPageCards];
  const maxLen = Math.max(webCardsAll.length, brandingCardsAll.length, socialPageCards.length);
  for (let i = 0; i < maxLen; i++) {
    for (let k = 0; k < sets.length; k++) {
      if (sets[k][i]) allCards.push(sets[k][i]);
    }
  }

  /* ---------- svg snippets ---------- */
  const ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"></path></svg>';
  const PLAY = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#143C66"><path d="M7 4v16l13-8z"></path></svg>';

  /* ---------- categories ----------
     One mark each, all drawn on the same 24px grid at the same weight: the
     grid of panes, the palette, the screen, and a megaphone for the work that
     runs in a feed or a paid placement. */
  function catIcon(body) {
    return '<svg class="iw-seg__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" ' +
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
    /* A megaphone, drawn as the cone and one sound arc. It carried a handle
       too, which at 16px only crowded the cone into half the box. */
    { id: "social", label: "Social and Ads", icon: catIcon(
      '<path d="M15 4.5 7 9.5H4.5A1.5 1.5 0 0 0 3 11v2a1.5 1.5 0 0 0 1.5 1.5H7l8 5z"></path>' +
      '<path d="M18.5 9.2a4.2 4.2 0 0 1 0 5.6"></path>') }
  ];

  /* ---------- state ---------- */
  const state = { filter: "all" };

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  function cardHTML(card) {
    const play = card.play
      ? '<div class="iw-play">' + PLAY + '</div>'
      : "";
    return '' +
      '<div class="iw-card">' +
        '<div class="img">' +
          '<img src="' + card.image + '" alt="' + (card.url ? esc(card.title) + ' homepage' : '') + '" loading="lazy">' + play +
        '</div>' +
        '<div class="iw-panel">' +
          '<div class="iw-panel-title">' + esc(card.title) + '</div>' +
          '<a class="iw-panel-cta" href="' + esc(card.url || "#") + '">' + esc(card.cta || "View More") + ARROW + '</a>' +
        '</div>' +
      '</div>';
  }

  // Empty works shell: grid fills progressively, fade hints there's more below.
  function worksHTML() {
    return '<div class="iw-works">' +
             '<div class="iw-grid"></div>' +
             '<div class="iw-fade" data-fade></div>' +
             '<div class="iw-sentinel" data-sentinel></div>' +
           '</div>';
  }

  const WORKS_INITIAL = 9;   // cards on first paint (3 rows)
  const WORKS_STEP = 9;      // cards revealed per scroll batch — the stylesheet
                           // staggers the reveal off this, in .iw-card.reveal
  let moreObserver = null; // watches the sentinel; torn down between renders

  // Fill a works grid in batches, revealing more as the sentinel scrolls into view.
  function setupProgressive(host, cards) {
    if (moreObserver) { moreObserver.disconnect(); moreObserver = null; }
    const grid = host.querySelector(".iw-grid");
    const fade = host.querySelector("[data-fade]");
    const sentinel = host.querySelector("[data-sentinel]");
    if (!grid) return;
    let shown = 0;
    const tmp = document.createElement("div");

    function appendBatch(n) {
      const end = Math.min(shown + n, cards.length);
      for (let i = shown; i < end; i++) {
        tmp.innerHTML = cardHTML(cards[i]);
        const card = tmp.firstChild;
        // The stagger within a batch is the stylesheet's, off :nth-child —
        // every batch is WORKS_STEP long, so a card's place in its batch is
        // its place in the grid, counted in nines.
        card.classList.add("reveal");
        card.addEventListener("animationend", function () {
          this.classList.remove("reveal");
        }, { once: true });
        grid.appendChild(card);
      }
      shown = end;
      if (shown >= cards.length) {
        if (fade) fade.classList.add("hidden");
        if (moreObserver) { moreObserver.disconnect(); moreObserver = null; }
      }
    }

    appendBatch(WORKS_INITIAL);
    if (shown < cards.length) {
      if ("IntersectionObserver" in window) {
        moreObserver = new IntersectionObserver(function (entries) {
          for (let k = 0; k < entries.length; k++) {
            if (entries[k].isIntersecting) { appendBatch(WORKS_STEP); break; }
          }
        }, { rootMargin: "0px 0px 200px 0px" });
        moreObserver.observe(sentinel);
      } else {
        appendBatch(cards.length); // no IO support: show everything
      }
    }
  }

  // The tabs differ only in the cards they carry, so they share one shell.
  function renderSections() {
    const host = document.getElementById("iw-sections");
    const f = state.filter;
    const cards = f === "branding" ? brandingCardsAll
              : f === "web" ? webCardsAll
              : f === "social" ? socialCardsAll
              : allCards;

    host.innerHTML =
      '<section class="iw-section enter"><div class="iw-wrap">' + worksHTML() + '</div></section>';

    setupProgressive(host, cards);
  }

  /* ---------- filter: a segmented control ----------
     Built once and then only re-marked, so the fill slides from one segment to
     the next instead of being thrown away and redrawn in place. */
  let segEl = null, segBtns = [];

  function buildPills() {
    const row = document.getElementById("iw-filter-row");
    if (!row) return;

    row.innerHTML =
      '<div class="iw-seg" role="group" aria-label="Filter work by category">' +
        '<span class="iw-seg__fill" aria-hidden="true"></span>' +
        CATS.map(function (c) {
          return '<button type="button" class="iw-seg__btn" data-cat="' + c.id + '">' +
            c.icon + '<span>' + esc(c.label) + '</span></button>';
        }).join("") +
      '</div>';

    segEl = row.querySelector(".iw-seg");
    segBtns = Array.from(row.querySelectorAll(".iw-seg__btn"));

    segBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = btn.getAttribute("data-cat");
        if (id === state.filter) return;
        state.filter = id;
        markPills();
        renderSections();
      });
    });

    markPills();
    window.addEventListener("resize", moveFill, { passive: true });

    // The labels are set in a web font, and the first measurement happens
    // before it lands: the segments are still at the fallback's widths, and the
    // fill would be cut to those and never correct itself. Watching the
    // segments catches the reflow when the font arrives — document.fonts.ready
    // does not, since it can resolve before the face is even requested.
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(moveFill);
      ro.observe(segEl);
      segBtns.forEach(function (b) { ro.observe(b); });
    } else if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(moveFill);
    }
  }

  function markPills() {
    segBtns.forEach(function (btn) {
      const on = btn.getAttribute("data-cat") === state.filter;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    moveFill();
  }

  // The fill is laid over the active segment from measurement, not from a
  // width the stylesheet could know: the labels are different lengths.
  function moveFill() {
    if (!segEl) return;
    const on = segEl.querySelector(".iw-seg__btn.is-on");
    if (!on) return;
    segEl.style.setProperty("--fill-x", on.offsetLeft + "px");
    segEl.style.setProperty("--fill-w", on.offsetWidth + "px");
    // Until this runs the active label would be white on nothing, so the
    // stylesheet holds it in navy and only hands it over once there is a fill.
    segEl.classList.add("is-measured");

    // Sliding is enabled a frame after the fill first lands, so the control
    // arrives already formed instead of growing out of the left edge.
    if (!segEl.classList.contains("is-live")) {
      requestAnimationFrame(function () { segEl.classList.add("is-live"); });
    }
  }

  /* ---------- boot ---------- */
  function boot() {
    buildPills();
    renderSections();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
