"use strict";

const menuToggle = document.querySelector(".menu-toggle");
const menu = document.querySelector("#menu");

function setMenu(open) {
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  menu.classList.toggle("open", open);
}

menuToggle.addEventListener("click", (event) => {
  const open = !menu.classList.contains("open");
  setMenu(open);
  if (open && event.detail === 0) menu.querySelector("a").focus();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.classList.contains("open")) {
    setMenu(false);
    menuToggle.focus();
  }
});
function closeOutside(e) {
  if (menu.classList.contains("open") && !e.target.closest(".bar")) setMenu(false);
}
document.addEventListener("click", closeOutside);
document.addEventListener("focusin", closeOutside);
matchMedia("(max-width: 960px)").addEventListener("change", () => setMenu(false));

// Manual carousel keeps the visitor in control of the reading pace.
const hero = document.querySelector(".hero");
if (hero) {
  const slides = [...hero.querySelectorAll(".slide")];
  const progress = hero.querySelector(".pagination");
  const featuredLink = hero.querySelector(".featured-link");
  let index = 0;
  function advance(step) {
    index = (index + slides.length + step) % slides.length;
    slides.forEach((slide, i) => {
      slide.inert = index !== i;
      slide.classList.toggle("current", index === i);
      slide.setAttribute("aria-hidden", String(index !== i));
    });
    featuredLink.hidden = index !== 0;
    progress.querySelector("span").textContent = String(index + 1).padStart(2, "0");
    progress.style.setProperty("--progress", (index + 1) / slides.length);
    hero.querySelector("[aria-live]").textContent =
      "Slide " +
      (index + 1) +
      " of " +
      slides.length +
      ". " +
      slides[index].querySelector("h1,h2").textContent.replace(".", ". ").replace(/\s+/g, " ").trim();
  }
  hero.querySelectorAll("[data-step]").forEach((button) => {
    button.addEventListener("click", () => advance(Number(button.dataset.step)));
    button.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") advance(1);
      if (e.key === "ArrowLeft") advance(-1);
    });
  });
  let start;
  hero.addEventListener(
    "touchstart",
    (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  hero.addEventListener("touchend", (e) => {
    if (!start || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) advance(dx < 0 ? 1 : -1);
    start = null;
  });
}

// YouTube only loads when a visitor chooses a video.
const viewer = document.querySelector(".viewer");
const viewerBody = viewer.querySelector(".viewer-body");
const title = viewer.querySelector("#viewer-title");
const original = viewer.querySelector(".original");
const titles = {
  Rl161MfVGfk: "GDLU Executive Staff Podcast",
  UcEpApzqw2k: "GDLU Youth Podcast",
  B8yfflIFgvw: "GDLU Productions with Zohran Mamdani",
};
document.querySelectorAll("[data-video],[data-photo]").forEach((trigger) => {
  trigger.addEventListener("click", (e) => {
    const id = trigger.dataset.video;
    if (id && (e.ctrlKey || e.metaKey || e.shiftKey || location.protocol === "file:")) return;
    e.preventDefault();
    if (id) {
      const frame = document.createElement("iframe");
      title.textContent = frame.title = titles[id];
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
      viewerBody.replaceChildren(frame);
      original.href = trigger.href;
      original.textContent = "Watch on YouTube";
    } else {
      const photo = trigger.querySelector("img").cloneNode();
      photo.loading = "eager";
      title.textContent = photo.alt;
      viewerBody.replaceChildren(photo);
      original.href = photo.src;
      original.textContent = "Open full size";
    }
    viewer.showModal();
  });
});
viewer.querySelector(".viewer-head button").addEventListener("click", () => viewer.close());
viewer.addEventListener("click", (event) => {
  if (event.target !== viewer) return;
  const r = viewer.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)
    viewer.close();
});
viewer.addEventListener("close", () => viewerBody.replaceChildren());

// Keep each program name and its photo in sync, including the enlarged view.
const team = document.querySelector("#team");
if (team) {
  const buttons = document.querySelectorAll(".hospital-list button");
  const photo = team.querySelector("img");
  buttons.forEach((button) =>
    button.addEventListener("click", () => {
      buttons.forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
      photo.src = button.dataset.img;
      photo.alt = button.dataset.alt;
      team.querySelector(".zoom").setAttribute("aria-label", "Enlarge photo — " + photo.alt);
      team.querySelector("figcaption span").textContent = button.querySelector("small").textContent;
    }),
  );
}
