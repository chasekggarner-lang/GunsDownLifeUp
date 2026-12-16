"use strict";

(() => {
  const deck = document.querySelector(".mission figure");
  if (!deck) return;
  const pile = deck.querySelector("button[data-photo]");
  const caption = deck.querySelector("figcaption");
  const original = pile.querySelector("img");
  const credit = caption.querySelector("a");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const photos = [
    {
      src: original.getAttribute("src"),
      alt: original.alt,
      title: "GDLU at Lincoln Hospital",
      link: credit.textContent,
      href: credit.getAttribute("href"),
    },
    {
      src: "assets/gdlu-community-rally-voices.webp",
      alt: "Speakers and neighbors holding GDLU signs at a community rally",
      title: "Neighbors at a GDLU rally",
      link: "Community gallery",
      href: "media.html#gallery",
    },
    {
      src: "assets/gdlu-community-group.webp",
      alt: "Young people holding up their Guns Down Life Up shirts",
      title: "The shirts behind the movement",
      link: "Our story",
      href: "about.html",
    },
  ];

  const expand = pile.querySelector(".circle");
  const prints = photos.map((photo, i) => {
    const print = document.createElement("span");
    print.className = "deck-print";
    const img = i ? new Image() : original;
    img.loading = "lazy";
    img.draggable = false;
    img.alt = photo.alt;
    img.src = photo.src;
    print.append(img);
    return print;
  });

  deck.classList.add("mission-deck");
  const stage = document.createElement("div");
  stage.className = "deck-stage";
  pile.before(stage);
  stage.append(pile);
  pile.setAttribute("aria-keyshortcuts", "ArrowLeft ArrowRight");
  caption.innerHTML = `
    <span class="deck-label" aria-live="polite" aria-atomic="true">
      <strong></strong>
    </span>
    <span class="deck-buttons">
      <button type="button" aria-label="Previous mission photo">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>
      </button>
      <span class="deck-position"></span>
      <button type="button" aria-label="Next mission photo">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
      </button>
    </span>`;
  const label = caption.querySelector(".deck-label");
  label.append(credit);
  const [prev, next] = caption.querySelectorAll("button");
  let index = 0;
  let drag;
  let suppressClick = false;

  // The existing site's viewer reads the first image in the trigger.
  function show() {
    const photo = photos[index];
    pile.replaceChildren(...prints.slice(index), ...prints.slice(0, index), expand);
    pile.setAttribute("aria-label", "Enlarge photo — " + photo.alt);
    label.querySelector("strong").textContent = photo.title;
    credit.href = photo.href;
    credit.textContent = photo.link;
    caption.querySelector(".deck-position").textContent = index + 1 + " / " + photos.length;
  }
  show();

  // Adapted from Kokonut UI's Throw Deck. Constrain flights to this column.
  const throwDistance = 0.3;
  const throwVelocity = 0.5;
  const sampleWindow = 90;
  const slop = 6;

  function settle() {
    for (const print of prints) {
      print.getAnimations().forEach((animation) => animation.cancel());
    }
  }

  function cycle(step) {
    if (drag) return;
    settle();
    const outgoing = prints[index];
    const start = getComputedStyle(outgoing).transform;
    outgoing.style.removeProperty("transform");
    index = (index + step + photos.length) % photos.length;
    const incoming = prints[index];
    const from = getComputedStyle(incoming).transform;
    show();
    if (reduced.matches) return;
    incoming.animate([{ transform: from }, { transform: "none" }], {
      duration: 350,
      easing: "cubic-bezier(.2,.92,.22,1.12)",
    });
    outgoing.animate(
      [
        { transform: start, opacity: 1, zIndex: 5 },
        {
          transform: `translate(${-step * 87}%, -8%) rotate(${-step * 14}deg)`,
          opacity: 0,
          zIndex: 5,
          offset: 0.5,
        },
        {
          transform: `translateX(${-step * 12}%) rotate(${-step * 8}deg)`,
          opacity: 0,
          zIndex: 0,
          offset: 0.51,
        },
        { transform: getComputedStyle(outgoing).transform, opacity: 1, zIndex: 0 },
      ],
      { duration: 430, easing: "ease-in-out" },
    );
  }

  prev.addEventListener("click", () => cycle(-1));
  next.addEventListener("click", () => cycle(1));
  deck.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    cycle(event.key === "ArrowLeft" ? -1 : 1);
  });
  pile.addEventListener("pointerdown", (event) => {
    if (drag || !event.isPrimary || event.button !== 0) return;
    settle();
    suppressClick = false;
    const rect = pile.getBoundingClientRect();
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      width: rect.width,
      lever: event.clientY < rect.top + rect.height / 2 ? 1 : -1,
      previous: false,
      samples: [event],
    };
    pile.setPointerCapture(event.pointerId);
  });
  pile.addEventListener("pointermove", (event) => {
    if (event.pointerId !== drag?.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!suppressClick) {
      if (Math.hypot(dx, dy) < slop) return;
      suppressClick = true;
      if (Math.abs(dx) < Math.abs(dy)) {
        drag = null;
        pile.releasePointerCapture(event.pointerId);
        return;
      }
      pile.classList.add("dragging");
    }
    drag.samples.push(event);
    if (drag.samples.length > 24) drag.samples.shift();
    if (reduced.matches) return;
    if (drag.previous !== dx > 0) {
      drag.previous = dx > 0;
      pile.insertBefore(pile.children[2], pile.children[1]);
    }
    const offset = Math.max(-0.78, Math.min(0.78, dx / drag.width));
    const tilt = offset * 18 * drag.lever;
    prints[index].style.transform = `translateX(${offset * 100}%) rotate(${tilt}deg)`;
  });

  function release(event) {
    if (event.pointerId !== drag?.id) return;
    const lastDrag = drag;
    drag = null;
    pile.classList.remove("dragging");
    if (!suppressClick) return;
    const dx = event.clientX - lastDrag.x;
    const first = lastDrag.samples.find((sample) => event.timeStamp - sample.timeStamp <= sampleWindow);
    const elapsed = first ? event.timeStamp - first.timeStamp : 0;
    const speed = elapsed >= 8 ? (event.clientX - first.clientX) / elapsed : 0;
    const heading = Math.sign(dx) * speed;
    const far = Math.abs(dx) >= lastDrag.width * throwDistance && heading > -0.3;
    if (event.type === "pointerup" && (far || heading > throwVelocity)) {
      cycle(dx < 0 ? 1 : -1);
    } else {
      if (lastDrag.previous) pile.insertBefore(pile.children[2], pile.children[1]);
      const card = prints[index];
      const from = card.style.transform;
      card.style.removeProperty("transform");
      if (from && !reduced.matches) {
        card.animate([{ transform: from }, { transform: "none" }], {
          duration: 280,
          easing: "cubic-bezier(.2,1,.32,1.12)",
        });
      }
    }
  }
  ["pointerup", "pointercancel", "lostpointercapture"].forEach((name) =>
    pile.addEventListener(name, release),
  );
  pile.addEventListener(
    "click",
    (event) => {
      if (suppressClick && event.detail !== 0) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true,
  );
  reduced.addEventListener("change", settle);
})();
