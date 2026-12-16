"use strict";

(() => {
  const destinations = [
    [
      "Family support gathering",
      "Events",
      "events.html#gathering",
      "meeting calendar schedule date Henry bereavement loss event flyer monthly",
    ],
    [
      "Contact the team",
      "Get Involved",
      "involved.html#contact",
      "email phone address directions partnership volunteer contact us help school dobbins mentor get involved",
    ],
    [
      "Youth mentorship",
      "Our Work",
      "work.html#approach",
      "youth programs job training prevention intervention support services mentor school",
    ],
    [
      "Dr. James “Jimbo” Dobbins III",
      "About Us",
      "about.html#leadership",
      "leadership director recognition awards",
    ],
    [
      "Zohran Mamdani",
      "Media",
      "media.html#mamdani",
      "featured video conversation interview gdlu productions",
    ],
    ["Watch videos & podcasts", "Media", "media.html", "productions staff interviews youth video youtube"],
    [
      "Hospital programs",
      "Impact",
      "impact.html#network",
      "network lincoln jacobi harlem kings county woodhull brooklyn bronx hvip kavi wick",
    ],
    ["Community photos", "Media", "media.html#gallery", "gallery photos rally pictures"],
    ["Our impact", "Impact", "impact.html", "numbers results statistics report evidence facts data"],
    ["How we help", "Our Work", "work.html", "our work services violence interruption case management"],
    ["Citywide research", "Impact", "impact.html#research", "cms new york study comptroller sources"],
    ["Our history", "About Us", "about.html#history", "about us story origin roots timeline launch 2011"],
    ["United mural", "Our Work", "work.html#united", "art bronx youth lincoln stories"],
    [
      "Proposed programs",
      "Our Work",
      "work.html#future",
      "youth workshop future ideas ai book club technology stem robotics entrepreneurship learning",
    ],
    [
      "Surviving the Hood",
      "Partners",
      "index.html#partners",
      "partnership theater theatre musical play community hip hop stage heyward",
    ],
    ["Home", "GDLU", "index.html", "guns down life up mission"],
  ];

  const searchIcon =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.6" cy="10.6" r="6.9"/><path d="m16 16 5 5"/></svg>';
  const open = document.createElement("button");
  open.className = "finder-open";
  open.type = "button";
  open.setAttribute("aria-haspopup", "dialog");
  open.setAttribute("aria-label", "Search the site");
  open.setAttribute("aria-keyshortcuts", "Meta+K Control+K");
  const mac = /mac|iphone|ipad/i.test(navigator.platform);
  open.title = "Search (" + (mac ? "⌘ K" : "Ctrl K") + ")";
  open.innerHTML = searchIcon + "<kbd>" + (mac ? "⌘ K" : "Ctrl K") + "</kbd>";
  document.querySelector(".bar .involve").before(open);

  const panel = document.createElement("dialog");
  panel.className = "finder";
  panel.setAttribute("aria-label", "Search Guns Down Life Up");
  panel.innerHTML = `
    <div class="finder-entry">
      ${searchIcon}
      <input type="text" role="combobox" autocomplete="off" spellcheck="false" autofocus
        aria-controls="finder-list" aria-autocomplete="list" aria-expanded="true"
        aria-label="Search the site" placeholder="Search Guns Down Life Up">
      <button class="finder-close" aria-label="Close search" type="button">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg>
      </button>
    </div>
    <div class="finder-heading" aria-live="polite"></div>
    <div id="finder-list" role="listbox" aria-label="Destinations"></div>
    <div class="finder-empty" hidden>No matches. Try “events”, “youth”, or “contact”.</div>
    <div class="finder-help" aria-hidden="true"><kbd>↑</kbd><kbd>↓</kbd> Navigate <kbd>Enter</kbd> Open <kbd>Esc</kbd> Close</div>`;
  document.body.append(panel);
  const input = panel.querySelector("input");
  const list = panel.querySelector("#finder-list");
  let active = 0;

  const WORD_BREAK = /[\s\-_/.]/;
  const WHITESPACE = /\s+/g;

  const isWordStart = (text, i) => i === 0 || WORD_BREAK.test(text[i - 1] ?? "");

  /** The first word start at or after `from` that holds `ch`, else `from`. */
  function nextWordStart(t, ch, from) {
    for (let j = from; j < t.length; j++) {
      if (t[j] === ch && isWordStart(t, j)) {
        return j;
      }
    }
    return from;
  }

  function subsequence(t, q, preferWordStarts) {
    const matches = [];
    let score = 0;
    let from = 0;
    for (const ch of q) {
      let i = t.indexOf(ch, from);
      if (i < 0) {
        return null;
      }
      const prev = matches.at(-1);
      // Unless it continues a run, jump ahead to a word start holding `ch`.
      if (preferWordStarts && (prev === undefined || i !== prev + 1)) {
        i = nextWordStart(t, ch, i);
      }
      score += prev !== undefined && i === prev + 1 ? 6 : 1;
      score += isWordStart(t, i) ? 8 : 0;
      score -= prev === undefined ? i * 0.5 : (i - prev - 1) * 0.2;
      matches.push(i);
      from = i + 1;
    }
    return { score, matches };
  }

  /**
   * Fuzzy match. Returns the matched character indices and a score that favours
   * contiguous runs, word starts and early matches; null when `query` is not a
   * subsequence of `text`.
   */
  function fuzzyMatch(text, query) {
    const t = text.toLowerCase();
    const q = query.toLowerCase().replace(WHITESPACE, "");
    if (!q) {
      return { score: 0, matches: [] };
    }
    const at = t.indexOf(q);
    if (at >= 0) {
      const matches = Array.from({ length: q.length }, (_, k) => at + k);
      return { score: 100 - at + (isWordStart(t, at) ? 30 : 0), matches };
    }
    return subsequence(t, q, true) ?? subsequence(t, q, false);
  }

  function rank([label, group, , tags], query) {
    if (!query) return { score: 0, matches: [] };
    const match = fuzzyMatch(label, query);
    const words = query.toLowerCase().split(WHITESPACE);
    const all = [label, group, tags].join(" ").toLowerCase();
    if (words.every((word) => all.includes(word))) {
      return match ?? { score: 70, matches: [] };
    }
    if (match && match.score >= query.length * 3) return match;
    return null;
  }

  function select(i, scroll = true) {
    const rows = list.children;
    if (!rows.length) return;
    rows[active]?.setAttribute("aria-selected", "false");
    active = (i + rows.length) % rows.length;
    rows[active].setAttribute("aria-selected", "true");
    input.setAttribute("aria-activedescendant", rows[active].id);
    if (scroll) rows[active].scrollIntoView({ block: "nearest", behavior: "instant" });
  }

  function render() {
    const query = input.value.trim();
    const results = destinations
      .map((item) => ({ item, hit: rank(item, query) }))
      .filter((result) => result.hit)
      .sort((a, b) => b.hit.score - a.hit.score);
    list.replaceChildren();
    input.removeAttribute("aria-activedescendant");
    panel.querySelector(".finder-heading").textContent = !query
      ? "Quick links"
      : results.length + (results.length === 1 ? " result" : " results");
    panel.querySelector(".finder-empty").hidden = results.length !== 0;
    results.forEach(({ item: [label, group, href], hit }, i) => {
      const row = document.createElement("a");
      row.href = href;
      row.id = "destination-" + i;
      row.setAttribute("role", "option");
      row.setAttribute("aria-label", label + ", " + group);
      row.tabIndex = -1;
      const name = document.createElement("span");
      for (const [index, ch] of [...label].entries()) {
        if (hit.matches.includes(index)) {
          const mark = document.createElement("mark");
          mark.textContent = ch;
          name.append(mark);
        } else name.append(ch);
      }
      const category = document.createElement("small");
      category.textContent = group;
      row.append(name, category);
      row.addEventListener("pointermove", (e) => {
        if (e.pointerType === "mouse" && active !== i) select(i, false);
      });
      row.addEventListener("click", () => panel.close());
      list.append(row);
    });
    list.scrollTop = 0;
    select(0, false);
  }

  function show() {
    if (document.querySelector("dialog[open]")) return;
    if (document.querySelector("#menu.open")) document.querySelector(".menu-toggle").click();
    input.value = "";
    render();
    panel.showModal();
    input.focus({ preventScroll: true });
  }
  open.addEventListener("click", show);
  panel.querySelector(".finder-close").addEventListener("click", () => panel.close());
  panel.addEventListener("click", (e) => {
    if (e.target !== panel) return;
    const r = panel.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) panel.close();
  });
  input.addEventListener("input", render);
  input.addEventListener("keydown", (e) => {
    if (e.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      select(active + (e.key === "ArrowDown" ? 1 : -1));
    }
    if (e.key === "Enter") {
      e.preventDefault();
      list.children[active]?.click();
    }
  });
  document.addEventListener("keydown", (e) => {
    if ((!e.metaKey && !e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "k") return;
    if (document.querySelector("dialog[open]:not(.finder)")) return;
    e.preventDefault();
    if (!e.repeat) panel.open ? panel.close() : show();
  });
})();
