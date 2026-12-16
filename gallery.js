"use strict";

(() => {
  const cards = [...document.querySelectorAll(".photos [data-photo]")];
  const viewer = document.querySelector(".viewer");
  if (!viewer || !cards.length) return;

  const head = viewer.querySelector(".viewer-head");
  const close = head.querySelector("button");
  const stage = viewer.querySelector(".viewer-body");
  const original = viewer.querySelector(".original");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const photos = cards.map((card) => card.querySelector("img"));
  const labels = {
    "gdlu-community-rally-voices.webp": "At the rally",
    "governor-community-moment.webp": "A visit with Governor Hochul",
    "gdlu-community-group.webp": "GDLU youth",
    "gdlu-community-rally-crowd.webp": "Street outreach",
    "network.webp": "Wear Orange Day",
  };

  function control(label, path) {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", label);
    if (path) {
      button.className = "gallery-step";
      button.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <path d="${path}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
    }
    return button;
  }

  const panel = document.createElement("div");
  panel.className = "gallery-panel";
  panel.innerHTML = `
    <p class="gallery-caption" aria-live="polite" aria-atomic="true">
      <span class="gallery-count"></span> <span class="gallery-description"></span>
    </p>
    <div class="gallery-navigation">
      <div class="gallery-strip" role="group" aria-label="Choose a photo"></div>
    </div>`;
  const strip = panel.querySelector(".gallery-strip");
  const prev = control("Previous photo", "M15 5 8 12l7 7");
  const next = control("Next photo", "m9 5 7 7-7 7");
  prev.setAttribute("aria-keyshortcuts", "ArrowLeft");
  next.setAttribute("aria-keyshortcuts", "ArrowRight");
  strip.before(prev);
  strip.after(next);

  let index, opener, image, drag, closing;
  const thumbs = photos.map((source, i) => {
    const button = control(`Photo ${i + 1} of ${cards.length}, ${source.alt}`);
    const preview = source.cloneNode();
    preview.alt = "";
    button.append(preview);
    button.addEventListener("click", () => show(i));
    strip.append(button);
    return button;
  });

  function animatePhoto(frames, duration) {
    if (reduced.matches || !image.animate) return;
    return image.animate(frames, { duration, easing: "cubic-bezier(.2,.75,.3,1)" });
  }

  function gridPosition() {
    const tile = cards[index].getBoundingClientRect();
    const full = image.getBoundingClientRect();
    if (tile.bottom < 0 || tile.top > innerHeight || !full.width || !full.height) {
      return { transform: "scale(.96)", opacity: 0 };
    }
    const dx = tile.x - full.x + (tile.width - full.width) / 2;
    const dy = tile.y - full.y + (tile.height - full.height) / 2;
    const scale = Math.max(tile.width / full.width, tile.height / full.height);
    const insetX = Math.max(0, (full.width - tile.width / scale) / 2);
    const insetY = Math.max(0, (full.height - tile.height / scale) / 2);
    return {
      transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
      clipPath: `inset(${insetY}px ${insetX}px)`,
    };
  }

  const expanded = { transform: "none", clipPath: "inset(0px)", opacity: 1 };
  function show(i, direction = Math.sign(i - index)) {
    if (closing || drag) return;
    index = (i + cards.length) % cards.length;
    const source = photos[index];
    image.getAnimations().forEach((animation) => animation.cancel());
    image.alt = source.alt;
    image.src = original.href = source.src;
    panel.querySelector(".gallery-count").textContent = `${index + 1} / ${cards.length}`;
    panel.querySelector(".gallery-description").textContent = source.alt;
    thumbs.forEach((button, j) => button.setAttribute("aria-current", String(index === j)));
    const active = thumbs[index];
    strip.scrollLeft = active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
    if (direction) {
      animatePhoto([{ opacity: 0.45, transform: `translateX(${direction * 30}px)` }, expanded], 220);
    }
  }
  prev.addEventListener("click", () => show(index - 1));
  next.addEventListener("click", () => show(index + 1));

  cards.forEach((card, i) => {
    const caption = document.createElement("span");
    caption.className = "gallery-label";
    caption.textContent = labels[photos[i].src.split("/").pop()] || photos[i].alt;
    card.setAttribute("aria-label", "Enlarge photo — " + caption.textContent);
    card.setAttribute("aria-description", photos[i].alt);
    card.setAttribute("aria-haspopup", "dialog");
    card.append(caption);
    card.addEventListener("click", () => {
      opener = card;
      image = stage.querySelector("img");
      image.draggable = false;
      viewer.classList.add("gallery-open");
      head.querySelector("#viewer-title").textContent = "Community gallery";
      close.before(original);
      viewer.append(panel);
      show(i, 0);
      animatePhoto([gridPosition(), expanded], 320);
    });
  });

  function dismiss() {
    if (closing) return;
    closing = true;
    const from = { ...expanded, transform: getComputedStyle(image).transform };
    image.getAnimations().forEach((animation) => animation.cancel());
    image.style.transform = "";
    viewer.classList.add("gallery-closing");
    const exit = animatePhoto([from, gridPosition()], 220);
    if (exit)
      exit.finished.then(
        () => viewer.close(),
        () => viewer.close(),
      );
    else viewer.close();
  }

  viewer.addEventListener(
    "click",
    (event) => {
      if (!opener || !(close.contains(event.target) || event.target === viewer || event.target === stage))
        return;
      event.stopPropagation();
      dismiss();
    },
    true,
  );
  viewer.addEventListener("cancel", (event) => {
    if (!opener) return;
    event.preventDefault();
    dismiss();
  });
  viewer.addEventListener("close", () => {
    if (!opener) return;
    viewer.classList.remove("gallery-open", "gallery-closing");
    panel.remove();
    viewer.append(original);
    opener.focus({ preventScroll: true });
    opener = image = drag = null;
    closing = false;
  });

  viewer.addEventListener("keydown", (event) => {
    if (!opener || event.altKey || event.metaKey || event.ctrlKey) return;
    const targets = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: cards.length - 1 };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    show(targets[event.key]);
    if (strip.contains(event.target)) thumbs[index].focus({ preventScroll: true });
  });

  stage.addEventListener("pointerdown", (event) => {
    if (event.target !== image || !event.isPrimary || event.button !== 0 || closing) return;
    image.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  stage.addEventListener("pointermove", (event) => {
    if (event.pointerId !== drag?.id || reduced.matches) return;
    const dx = event.clientX - drag.x;
    const dy = Math.max(0, event.clientY - drag.y);
    image.style.transform =
      Math.abs(dx) > dy
        ? `translateX(${dx * 0.45}px)`
        : `translateY(${dy}px) scale(${1 - Math.min(dy / innerHeight, 0.18)})`;
  });
  function finishDrag(event) {
    if (event.pointerId !== drag?.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag = null;
    if (event.type === "pointerup" && dy > Math.max(Math.abs(dx), Math.min(85, innerHeight * 0.15))) {
      dismiss();
      return;
    }
    const transform = image.style.transform;
    image.style.transform = "";
    if (event.type === "pointerup" && Math.abs(dx) > Math.max(42, Math.abs(dy))) {
      show(index - Math.sign(dx));
    } else if (transform) {
      animatePhoto([{ transform }, expanded], 180);
    }
  }
  stage.addEventListener("pointerup", finishDrag);
  stage.addEventListener("lostpointercapture", finishDrag);
})();
