"use strict";

(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const svg = (paths) =>
    '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none">' +
    paths +
    "</svg>";
  const left = svg('<path d="m15 5-7 7 7 7"/>');
  const right = svg('<path d="m9 5 7 7-7 7"/>');

  function nav() {
    const menu = document.querySelector("#menu");
    const current = menu.querySelector("[aria-current]");
    const cursor = document.createElement("span");
    cursor.className = "nav-cursor";
    cursor.setAttribute("aria-hidden", "true");
    menu.append(cursor);
    const desktop = matchMedia("(min-width: 961px)");
    const move = (link) => {
      if (!desktop.matches) {
        cursor.removeAttribute("style");
        return;
      }
      cursor.style.opacity = link ? "1" : "0";
      if (!link) return;
      cursor.style.width = link.offsetWidth + "px";
      cursor.style.transform = "translateX(" + link.offsetLeft + "px)";
    };
    const reset = () => move(menu.querySelector("a:focus-visible") || current);
    menu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("pointerenter", () => move(link));
      link.addEventListener("focus", () => move(link));
    });
    menu.addEventListener("pointerleave", reset);
    menu.addEventListener("focusout", () => requestAnimationFrame(reset));
    new ResizeObserver(reset).observe(menu);
    reset();
  }

  function slideLabels() {
    document.querySelectorAll("a.btn").forEach((link) => {
      const label = document.createElement("span");
      label.className = "label-window";
      const row = document.createElement("span");
      for (const child of [...link.childNodes]) {
        if (child.nodeName.toLowerCase() !== "svg") row.append(child);
      }
      const twin = row.cloneNode(true);
      twin.setAttribute("aria-hidden", "true");
      label.append(row, twin);
      link.append(label);
    });
  }

  function ink() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("drawn");
        observer.unobserve(entry.target);
      });
    });
    document.querySelectorAll(".pen-loop,.pen-wash,.pen-line").forEach((el) => {
      if (el.matches(".pen-loop")) {
        const loop = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        loop.setAttribute("viewBox", "0 0 200 100");
        loop.setAttribute("preserveAspectRatio", "none");
        loop.setAttribute("aria-hidden", "true");
        const points = [];
        const tilt = -0.055;
        for (let step = 0; step <= 96; step++) {
          const t = step / 96;
          const a = -2.15 + (2 * Math.PI + 0.63) * t;
          const grow = 0.964 + 0.072 * t + 0.012 * Math.sin(3 * a);
          const x = 108 * grow * Math.cos(a);
          const y = 52 * grow * Math.sin(a);
          points.push(
            [100 + x * Math.cos(tilt) - y * Math.sin(tilt), 50 + x * Math.sin(tilt) + y * Math.cos(tilt)]
              .map((n) => n.toFixed(1))
              .join(" "),
          );
        }
        loop.innerHTML =
          '<path fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" pathLength="1" d="M' +
          points.join(" L") +
          '"/>';
        el.prepend(loop);
      }
      observer.observe(el);
    });
  }

  // A printed wave on the lime bands. Rasterize on resize or pointer input only.
  function halftone(band) {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.setAttribute("aria-hidden", "true");
    canvas.className = "ink-screen";
    band.prepend(canvas);
    let w, h, pending, pointer;
    function draw() {
      pending = null;
      ctx.clearRect(0, 0, w, h);
      const cell = w < 400 ? 7 : 9;
      const angle = -Math.PI / 12;
      const c = Math.cos(angle),
        s = Math.sin(angle);
      const n = Math.ceil(Math.hypot(w, h) / (2 * cell)) + 1;
      ctx.fillStyle = "#101310";
      ctx.beginPath();
      for (let j = -n; j <= n; j++) {
        for (let i = -n; i <= n; i++) {
          const x = w / 2 + (i * c - j * s) * cell;
          const y = h / 2 + (i * s + j * c) * cell;
          if (x < -cell || y < -cell || x > w + cell || y > h + cell) continue;
          const phase = (5.7 * x) / w;
          const distance = y / h - 0.46 - 0.37 * Math.cos(phase);
          const wave = Math.exp(-distance * distance * 6);
          const lens = pointer ? Math.max(0, 1 - Math.hypot(x - pointer.x, y - pointer.y) / 114) : 0;
          const r = cell * 0.45 * Math.sqrt(wave) * (1 - 0.85 * lens);
          if (r < 0.32) continue;
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, Math.PI * 2);
        }
      }
      ctx.fill();
    }
    function redraw() {
      if (!pending) pending = requestAnimationFrame(draw);
    }
    new ResizeObserver(() => {
      const dpi = Math.min(devicePixelRatio, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpi);
      canvas.height = Math.round(h * dpi);
      ctx.setTransform(dpi, 0, 0, dpi, 0, 0);
      redraw();
    }).observe(canvas);
    band.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || reduced.matches) return;
      const rect = canvas.getBoundingClientRect();
      pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      redraw();
    });
    band.addEventListener("pointerleave", () => {
      pointer = null;
      redraw();
    });
  }

  function videoRail(grid) {
    const cards = [...grid.querySelectorAll(".clip")];
    const row = grid.previousElementSibling;
    const channel = row?.querySelector(".btn");
    if (cards.length < 2 || !channel) return;
    // Start with every program visible. Keep swipe browsing available by choice.
    const switcher = document.createElement("button");
    switcher.type = "button";
    switcher.className = "video-mode";
    const carouselIcon = svg('<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M1 7v10m22-10v10"/>');
    const listIcon = svg('<path d="M4 6h16M4 12h16M4 18h16"/>');
    const actions = document.createElement("div");
    actions.className = "video-actions";
    actions.append(channel, switcher);
    row.append(actions);
    const tools = document.createElement("div");
    tools.className = "rail-tools";
    tools.innerHTML = `<span class="rail-meter" aria-hidden="true"></span>
      <span class="rail-status" aria-live="polite" aria-atomic="true"></span>
      <button type="button" aria-label="Previous video">${left}</button><button type="button" aria-label="Next video">${right}</button>`;
    const [prev, next] = tools.querySelectorAll("button");
    const position = tools.querySelector(".rail-status");
    grid.after(tools);
    let active = -1;
    function update() {
      const step = cards[1].offsetLeft - cards[0].offsetLeft;
      const n = step ? Math.min(cards.length - 1, Math.max(0, Math.round(grid.scrollLeft / step))) : 0;
      if (n === active) return;
      active = n;
      cards.forEach((card, i) => card.classList.toggle("in-focus", i === active));
      position.textContent = active + 1 + " / " + cards.length;
      tools.style.setProperty("--fill", (active + 1) / cards.length);
      prev.setAttribute("aria-disabled", String(active === 0));
      next.setAttribute("aria-disabled", String(active === cards.length - 1));
    }
    function go(index) {
      if (index < 0 || index >= cards.length) return;
      grid.scrollTo({
        left: cards[index].offsetLeft - cards[0].offsetLeft,
        behavior: reduced.matches ? "instant" : "smooth",
      });
    }
    function setMode(swipe) {
      grid.classList.toggle("swipe-mode", swipe);
      switcher.innerHTML = swipe ? listIcon + "List view" : carouselIcon + "Swipe view";
      grid.scrollLeft = 0;
      update();
    }
    switcher.addEventListener("click", () => setMode(!grid.classList.contains("swipe-mode")));
    setMode(false);
    prev.addEventListener("click", () => go(active - 1));
    next.addEventListener("click", () => go(active + 1));
    grid.addEventListener("scroll", update, { passive: true });
    new ResizeObserver(update).observe(grid);
    update();
  }

  function copyActions() {
    const links = document.querySelectorAll(
      ".contact .info a,.event-info a[href^='mailto:'],.event-info .info a",
    );
    if (!links.length) return;
    const toast = document.createElement("div");
    toast.className = "feedback";
    toast.setAttribute("role", "status");
    document.body.append(toast);
    const copy = svg(
      '<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M4 16a2 2 0 0 1-1-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 1"/>',
    );
    const check = svg('<path d="m4 13 5 5L20 6"/>');
    let timer;
    links.forEach((link) => {
      const email = link.protocol === "mailto:";
      const phone = link.protocol === "tel:";
      const text =
        email || phone
          ? link.textContent.trim()
          : "NYC Health + Hospitals/Lincoln, 234 East 149th Street, Bronx, NY 10451";
      const type = email ? "Email address" : phone ? "Phone number" : "Address";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "copy-action";
      button.title = "Copy " + type.toLowerCase();
      button.setAttribute("aria-label", button.title);
      button.innerHTML = copy;
      let iconTimer;
      button.addEventListener("click", async () => {
        clearTimeout(iconTimer);
        clearTimeout(timer);
        toast.classList.remove("visible");
        try {
          await navigator.clipboard.writeText(text);
          button.innerHTML = check;
          toast.textContent = type + " copied";
          iconTimer = setTimeout(() => (button.innerHTML = copy), 1800);
        } catch {
          button.innerHTML = copy;
          window.prompt("Copy " + type.toLowerCase(), text);
          return;
        }
        toast.classList.add("visible");
        timer = setTimeout(() => toast.classList.remove("visible"), 2200);
      });
      if (link.closest("li")) link.closest("li").append(button);
      else {
        const wrap = document.createElement("span");
        wrap.className = "email-action";
        link.before(wrap);
        wrap.append(link, button);
      }
    });
  }

  nav();
  slideLabels();
  ink();
  document.querySelectorAll(".stripe").forEach(halftone);
  document.querySelectorAll(".video-grid").forEach(videoRail);
  copyActions();

  function rollNumbers() {
    const roll = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const strong = entry.target;
          roll.unobserve(strong);
          if (reduced.matches) continue;
          const number = strong.firstChild;
          if (number.nodeType !== Node.TEXT_NODE) continue;
          const reel = document.createElement("b");
          reel.className = "digit-reel";
          reel.setAttribute("aria-hidden", "true");
          for (const digit of number.data.trim()) {
            const cell = document.createElement("i");
            cell.textContent = digit;
            reel.append(cell);
          }
          const accessible = document.createElement("b");
          accessible.className = "sr";
          accessible.textContent = number.data;
          number.replaceWith(accessible, reel);
          for (const [i, cell] of [...reel.children].entries()) {
            cell.animate([{ transform: "translateY(105%)" }, { transform: "translateY(0)" }], {
              duration: 370,
              delay: 80 + i * 44,
              easing: "cubic-bezier(.2,.8,.22,1)",
              fill: "backwards",
            });
          }
        }
      },
      { threshold: 0.3 },
    );
    document.querySelectorAll(".metric strong, .result-pair strong").forEach((el) => roll.observe(el));
  }

  function workshop(dl) {
    const phases = [...dl.querySelectorAll("dt")].map((term) => ({
      weeks: term.textContent.split(" · ")[0],
      name: term.textContent.split(" · ")[1],
      text: term.nextElementSibling.textContent,
    }));
    const container = document.createElement("div");
    container.className = "phases";
    container.innerHTML =
      '<div role="tablist" aria-label="Workshop phases"></div><div class="phase-content"></div>';
    const list = container.firstElementChild;
    const panels = container.lastElementChild;
    dl.replaceWith(container);
    let active = 0;
    function select(index, focus) {
      active = index;
      list.style.setProperty("--phase", active);
      phases.forEach((phase, i) => {
        const chosen = i === index;
        const tab = list.children[i];
        tab.setAttribute("aria-selected", String(chosen));
        tab.tabIndex = chosen ? 0 : -1;
        panels.children[i].hidden = !chosen;
      });
      if (focus) list.children[active].focus({ preventScroll: true });
    }
    phases.forEach(({ name, weeks, text }, i) => {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.textContent = name;
      tab.id = "phase-" + i;
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", "lesson-" + i);
      tab.addEventListener("click", () => select(i, false));
      const lesson = document.createElement("div");
      lesson.id = "lesson-" + i;
      lesson.setAttribute("role", "tabpanel");
      lesson.setAttribute("aria-labelledby", tab.id);
      lesson.tabIndex = 0;
      const title = document.createElement("strong");
      title.textContent = weeks;
      lesson.append(title, text);
      list.append(tab);
      panels.append(lesson);
    });
    select(0, false);
    list.addEventListener("keydown", (event) => {
      const n = phases.length;
      const to = { ArrowLeft: (active + n - 1) % n, ArrowRight: (active + 1) % n, Home: 0, End: n - 1 };
      if (!Object.hasOwn(to, event.key)) return;
      event.preventDefault();
      select(to[event.key], true);
    });
    let drag;
    panels.addEventListener("pointerdown", (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      drag = { x: event.clientX, id: event.pointerId, time: event.timeStamp };
      panels.setPointerCapture(event.pointerId);
    });
    function progress(x) {
      const raw = active + (drag.x - x) / panels.clientWidth;
      const last = phases.length - 1;
      if (raw < 0) return 0.35 * raw;
      if (raw > last) return last + 0.35 * (raw - last);
      return raw;
    }
    panels.addEventListener("pointermove", (event) => {
      if (drag?.id !== event.pointerId || reduced.matches) return;
      list.classList.add("tracking");
      list.style.setProperty("--phase", progress(event.clientX));
    });
    function finish(event) {
      if (drag?.id !== event.pointerId) return;
      const dx = drag.x - event.clientX;
      const speed = Math.abs(dx) / Math.max(event.timeStamp - drag.time, 1);
      const commit =
        Math.abs(dx) > Math.min(58, panels.clientWidth * 0.23) || (speed > 0.35 && Math.abs(dx) > 18);
      list.classList.remove("tracking");
      drag = null;
      const next = active + (event.type === "pointerup" && commit ? Math.sign(dx) : 0);
      const hasFocus = panels.contains(document.activeElement);
      select(Math.max(0, Math.min(phases.length - 1, next)), false);
      if (hasFocus) panels.children[active].focus({ preventScroll: true });
    }
    ["pointerup", "lostpointercapture", "pointercancel"].forEach((name) =>
      panels.addEventListener(name, finish),
    );
  }

  function sources(target, notes) {
    const links = target.matches("a") ? [target] : [...target.querySelectorAll("a")];
    const box = document.createElement("details");
    box.className = "source-box";
    const summary = document.createElement("summary");
    const marks = document.createElement("span");
    marks.className = "source-icons";
    marks.setAttribute("aria-hidden", "true");
    summary.append(marks, links.length === 1 ? "Source & context" : links.length + " sources");
    box.append(summary);
    target.before(box);
    links.forEach((link, i) => {
      const stamp = document.createElement("span");
      stamp.innerHTML = svg(
        i === 0
          ? '<path d="M5 3h10l4 4v14H5zM14 3v5h5M9 12h6m-6 4h5"/>'
          : '<path d="M2 9h20L12 3 2 9Zm3 3v6m5-6v6m4-6v6m5-6v6M2 21h20"/>',
      );
      marks.append(stamp);
      const row = document.createElement("div");
      const note = document.createElement("p");
      note.textContent = notes[i];
      const icon = stamp.cloneNode(true);
      icon.setAttribute("aria-hidden", "true");
      row.append(icon, link, note);
      box.append(row);
    });
    if (!target.matches("a")) target.remove();
  }

  function timeline(links) {
    let queued = false;
    function track() {
      queued = false;
      const midpoint = innerHeight * 0.53;
      let active = 0;
      for (const [i, link] of links.entries()) {
        if (link.getBoundingClientRect().top <= midpoint) active = i;
      }
      links.forEach((link, i) => {
        link.parentElement.classList.toggle("past", i < active);
        if (i === active) link.setAttribute("aria-current", "step");
        else link.removeAttribute("aria-current");
      });
    }
    function queue() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(track);
    }
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    track();
  }
  const years = document.querySelectorAll(".moment a.big");
  if (years.length) timeline(years);
  rollNumbers();
  const program = document.querySelector("#future dl");
  if (program) workshop(program);
  const report = document.querySelector(".results .textlink");
  if (report) {
    sources(report, [
      "The youth figure covers GDLU at Lincoln. The patient figure includes everyone treated for violent trauma across all five hospitals.",
    ]);
    sources(document.querySelector(".city .sources"), [
      "The study estimates how many shootings community violence intervention programs prevented from 2012 to 2024.",
      "The city announced three additional coverage areas in October 2026, bringing the total to 49.",
    ]);
  }
})();
