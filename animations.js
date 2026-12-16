"use strict";

(() => {
  if (!window.Motion) return;
  const { animate, hover, press, stagger, inView, scroll } = window.Motion;
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  const compact = matchMedia("(max-width: 960px)");
  const ease = [0.2, 0.7, 0.25, 1];
  const spring = { type: "spring", stiffness: 430, damping: 31 };

  function setup() {
    const cleanups = [];
    const active = new Set();
    const run = (...args) => {
      const animation = animate(...args);
      active.add(animation);
      animation.then(() => active.delete(animation));
      return animation;
    };

    function enter(elements, distance = 16, duration = 0.42) {
      if (!elements.length) return;
      // Keep copy readable on phones even if a browser suspends animation mid-scroll.
      const small = compact.matches;
      const offset = small ? distance * 0.5 : distance;
      const keyframes = { transform: ["translateY(" + offset + "px)", "translateY(0px)"] };
      if (!small) keyframes.opacity = [0, 1];
      run(elements, keyframes, {
        duration: small ? duration * 0.75 : duration,
        ease,
        delay: stagger(small ? 0.03 : 0.055),
      });
    }

    function observe(element, attribute, callback) {
      if (!element) return;
      const observer = new MutationObserver(callback);
      observer.observe(element, { attributeFilter: [attribute] });
      cleanups.push(() => observer.disconnect());
    }

    function revealSlide(slide) {
      enter(slide.querySelectorAll(".frame > :not(.feature-player), .feature-player .btn"));
      run(slide.querySelector(".backdrop"), { scale: [1.025, 1] }, { duration: 0.5, ease });
    }

    document.querySelectorAll(".slide").forEach((slide) => {
      const show = () => {
        if (slide.classList.contains("current")) revealSlide(slide);
      };
      show();
      observe(slide, "class", show);
    });

    enter(
      document.querySelectorAll(".intro .wrap > div > *, .event-head .wrap > *, .results h1, .media-head h1"),
    );

    for (const selector of [".section", ".numbers", ".video-grid", ".photos", ".result-pair", ".stripe"]) {
      cleanups.push(
        inView(
          selector,
          (section) => {
            const items = section.matches(".section")
              ? section.querySelectorAll("h2, .moment, .list .item, blockquote, figure")
              : section.querySelectorAll(":scope > :not(.wrap), :scope > .wrap > :not(.btn)");
            enter(items);
          },
          { margin: "0px 0px -4% 0px" },
        ),
      );
    }

    const bar = document.createElement("div");
    bar.className = "reading-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.append(bar);
    const progress = animate(bar, { scaleX: [0, 1] }, { ease: "linear" });
    cleanups.push(scroll(progress), () => {
      progress.cancel();
      bar.remove();
    });

    const controls = ".btn, button.circle, .social a, .menu-toggle, .watch, .finder-open";
    const hovered = new WeakSet();
    const pressed = new WeakSet();
    function update(el) {
      run(el, { scale: pressed.has(el) ? 0.955 : hovered.has(el) ? 1.035 : 1 }, spring);
    }
    cleanups.push(
      hover(controls, (el) => {
        hovered.add(el);
        update(el);
        return () => {
          hovered.delete(el);
          update(el);
        };
      }),
    );
    cleanups.push(
      press(controls, (el) => {
        pressed.add(el);
        update(el);
        return () => {
          pressed.delete(el);
          update(el);
        };
      }),
    );

    const nav = document.querySelector("#menu");
    observe(nav, "class", () => {
      if (nav.classList.contains("open")) enter(nav.querySelectorAll("a"), -8, 0.22);
    });
    const dialog = document.querySelector(".viewer");
    observe(dialog, "open", () => {
      if (dialog.open && !dialog.classList.contains("gallery-open"))
        run(
          dialog,
          {
            opacity: [0, 1],
            transform: ["translateY(12px) scale(.97)", "translateY(0px) scale(1)"],
          },
          { duration: 0.26, ease },
        );
    });
    document.querySelectorAll("details").forEach((item) => {
      observe(item, "open", () => {
        if (item.open) enter(item.querySelectorAll(".detail-text"), -8, 0.25);
      });
    });
    const team = document.querySelector("#team img");
    observe(team, "src", () => {
      run(
        team,
        { opacity: [0.3, 1], clipPath: ["inset(0 8% 0 0)", "inset(0 0% 0 0)"] },
        { duration: 0.32, ease },
      );
    });
    return () => {
      cleanups.forEach((stop) => stop());
      active.forEach((animation) => animation.complete());
      document.querySelectorAll(controls).forEach((el) => el.style.removeProperty("transform"));
    };
  }

  let stop;
  function sync() {
    stop?.();
    stop = preference.matches ? undefined : setup();
  }
  sync();
  preference.addEventListener("change", sync);
})();
