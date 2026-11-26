(function () {
  "use strict";

  const feed = document.getElementById("main");
  const dialog = document.getElementById("brief-dialog");
  const navLinks = Array.from(document.querySelectorAll(".scene-nav__link"));
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter((section) => section instanceof HTMLElement);
  let activeIndex = -1;

  const mobileViewportQuery = window.matchMedia
    ? window.matchMedia("(max-width: 860px)")
    : null;

  function isMobileViewport() {
    return mobileViewportQuery ? mobileViewportQuery.matches : window.innerWidth <= 860;
  }

  function activate(index) {
    if (index === activeIndex || !navLinks[index]) return;
    activeIndex = index;
    navLinks.forEach((link, linkIndex) => {
      const isActive = linkIndex === index;
      link.classList.toggle("is-active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function sceneTop(section) {
    return section.getBoundingClientRect().top - feed.getBoundingClientRect().top + feed.scrollTop;
  }

  function syncActiveFromScroll() {
    const feedRect = feed.getBoundingClientRect();
    const anchor = feedRect.top + feed.clientHeight * 0.42;
    let current = 0;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= anchor) current = index;
    });
    activate(current);
  }

  function scrollToScene(index, behavior) {
    const section = sections[index];
    if (!section) return;
    const top = sceneTop(section);
    const mode = behavior || (prefersReducedMotion() ? "auto" : "smooth");
    if (typeof feed.scrollTo === "function") {
      feed.scrollTo({ top, behavior: mode });
    } else {
      feed.scrollTop = top;
    }
    activate(index);
  }

  function updateHash(id) {
    const hash = "#" + id;
    if (window.location.hash === hash) return;
    try {
      if (window.history && typeof window.history.pushState === "function") {
        window.history.pushState(null, "", hash);
        return;
      }
    } catch (error) {}
    window.location.hash = hash;
  }

  function syncActiveFromHash(behavior) {
    const id = window.location.hash.replace(/^#/, "");
    const index = sections.findIndex((section) => section.id === id);
    if (index >= 0) scrollToScene(index, behavior);
  }

  function handleFeedLinkClick(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute("href").slice(1);
    const index = sections.findIndex((section) => section.id === id);
    if (index < 0) return;
    event.preventDefault();
    scrollToScene(index);
    updateHash(id);
  }

  function handleResize() {
    if (isMobileViewport()) return;
    requestAnimationFrame(() => {
      if (isMobileViewport() || (dialog && dialog.open)) return;
      const section = sections[activeIndex];
      if (!section) return;
      const top = sceneTop(section);
      if (typeof feed.scrollTo === "function") {
        feed.scrollTo({ top, behavior: "auto" });
      } else {
        feed.scrollTop = top;
      }
    });
  }

  document.addEventListener("click", handleFeedLinkClick);
  feed.addEventListener("scroll", syncActiveFromScroll, { passive: true });
  window.addEventListener("resize", handleResize);
  window.addEventListener("popstate", () => syncActiveFromHash("auto"));
  window.addEventListener("hashchange", () => syncActiveFromHash("auto"));
  syncActiveFromScroll();
  syncActiveFromHash("auto");

  const form = document.getElementById("brief-form");
  const copyButton = document.getElementById("copy-brief");
  const status = document.getElementById("brief-status");
  const nameField = document.getElementById("brief-name");
  const goalField = document.getElementById("brief-goal");
  const messageField = document.getElementById("brief-message");
  let lastOpener = null;

  function closeDialog() {
    if (typeof dialog.close === "function") {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
    }
  }

  function buildBrief() {
    const name = nameField.value.trim() || "—";
    const goal = goalField.value.trim() || "—";
    const details = messageField.value.trim() || "—";
    return [
      "BRIEF PROGETTO — DEMO LOCALE",
      "",
      "Nome o azienda: " + name,
      "Obiettivo principale: " + goal,
      "",
      "Dettagli:",
      details
    ].join("\n");
  }

  let fallbackArea = null;

  function removeFallback() {
    if (!fallbackArea) return;
    fallbackArea.parentElement.remove();
    fallbackArea = null;
  }

  function ensureFallback(text) {
    removeFallback();
    const wrapper = document.createElement("div");
    wrapper.className = "brief-fallback field";
    const label = document.createElement("label");
    label.setAttribute("for", "brief-manual-copy");
    label.textContent = "Brief completo da copiare";
    const area = document.createElement("textarea");
    area.id = "brief-manual-copy";
    area.rows = 8;
    area.readOnly = true;
    area.value = text;
    area.setAttribute("aria-describedby", "brief-status");
    wrapper.appendChild(label);
    wrapper.appendChild(area);
    form.appendChild(wrapper);
    fallbackArea = area;
    return area;
  }

  function fallbackCopy(text) {
    const previousFocus = document.activeElement;
    const area = ensureFallback(text);
    area.focus();
    area.select();
    let copied = false;
    try {
      copied = typeof document.execCommand === "function" && document.execCommand("copy");
    } catch (error) {
      copied = false;
    }
    if (copied) {
      removeFallback();
      if (previousFocus && typeof previousFocus.focus === "function") previousFocus.focus();
      return true;
    }
    area.focus();
    area.select();
    return false;
  }

  async function copyBrief() {
    const text = buildBrief();
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        return fallbackCopy(text);
      }
    }
    return fallbackCopy(text);
  }

  form.addEventListener("submit", (event) => event.preventDefault());

  document.querySelectorAll("[data-open-brief]").forEach((opener) => {
    opener.addEventListener("click", () => {
      lastOpener = opener;
      status.textContent = "Nessun dato viene inviato da questa pagina.";
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
      messageField.focus();
    });
  });

  document.querySelectorAll("[data-close-brief]").forEach((button) => {
    button.addEventListener("click", closeDialog);
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog();
  });

  dialog.addEventListener("close", () => {
    if (lastOpener && typeof lastOpener.focus === "function") lastOpener.focus({ preventScroll: true });
  });

  copyButton.addEventListener("click", async () => {
    try {
      const copied = await copyBrief();
      if (!copied) throw new Error("Copy failed");
      status.textContent = "Brief copiato negli appunti. Nessun dato è stato inviato.";
    } catch (error) {
      status.textContent = "Copia automatica non disponibile: il brief completo è selezionato, copialo manualmente.";
    }
  });

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (dialog && dialog.open) return;
    const target = event.target;
    if (target instanceof HTMLElement) {
      if (target.isContentEditable || target.hasAttribute("contenteditable")) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
    }
    let index = -1;
    if (event.key === "PageDown") index = Math.min(activeIndex + 1, sections.length - 1);
    if (event.key === "PageUp") index = Math.max(activeIndex - 1, 0);
    if (event.key === "Home") index = 0;
    if (event.key === "End") index = sections.length - 1;
    if (index < 0 || !sections[index]) return;
    event.preventDefault();
    scrollToScene(index);
  });

  const sceneSections = Array.from(document.querySelectorAll(".scene"));
  const sceneAnimations = new WeakMap();
  let previousSceneIndex = -1;

  function cancelSceneAnimations(section) {
    const animations = sceneAnimations.get(section);
    if (!animations) return;
    animations.forEach((animation) => {
      if (typeof animation.cancel === "function") animation.cancel();
    });
    sceneAnimations.delete(section);
  }

  function leaveScene(section) {
    cancelSceneAnimations(section);
    section.classList.remove("is-presenting");
  }

  function staggerTargets(inner) {
    if (!inner) return [];
    const isNarrative = (node) =>
      node instanceof HTMLElement &&
      node.matches("h1,h2,h3,.eyebrow,.lede,.section-intro,.actions,.service-card,.workflow-step");
    const head = inner.querySelector(".section-head");
    if (head) {
      const narrative = Array.from(head.children).filter(isNarrative);
      const cards = Array.from(
        inner.querySelectorAll(".service-grid > .service-card, .workflow-list > .workflow-step")
      );
      return narrative.concat(cards).slice(0, 12);
    }
    const copy = inner.querySelector(".intro__copy, .brix__copy");
    if (copy) return Array.from(copy.children).filter(isNarrative).slice(0, 12);
    return Array.from(inner.children).filter(isNarrative).slice(0, 12);
  }

  function enterScene(section) {
    cancelSceneAnimations(section);
    const index = sceneSections.indexOf(section);
    const direction = previousSceneIndex >= 0 && index < previousSceneIndex ? -1 : 1;
    previousSceneIndex = index;

    if (prefersReducedMotion() || typeof section.animate !== "function") {
      section.classList.remove("is-presenting");
      return;
    }

    section.classList.add("is-presenting");
    const animations = [];
    const inner = section.querySelector(".scene__inner");

    if (inner && typeof inner.animate === "function") {
      animations.push(
        inner.animate(
          [
            { opacity: 0.2, transform: `translateY(${direction * 40}px) scale(.98)` },
            { opacity: 1, transform: "none" }
          ],
          {
            duration: 600,
            easing: "cubic-bezier(.16, 1, .3, 1)",
            fill: "backwards"
          }
        )
      );
    }

    staggerTargets(inner).forEach((element, elementIndex) => {
      if (typeof element.animate !== "function") return;
      animations.push(
        element.animate(
          [
            { opacity: 0, transform: "translateY(24px)" },
            { opacity: 1, transform: "translateY(0)" }
          ],
          {
            duration: 500,
            delay: Math.min(elementIndex * 45, 270),
            easing: "cubic-bezier(.16, 1, .3, 1)",
            fill: "backwards"
          }
        )
      );
    });

    if (animations.length) sceneAnimations.set(section, animations);
  }

  if ("IntersectionObserver" in window && feed instanceof HTMLElement) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const section = entry.target;
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            enterScene(section);
          } else {
            leaveScene(section);
          }
        });
      },
      { root: feed, threshold: 0.6 }
    );
    sceneSections.forEach((section) => observer.observe(section));

    const motionQuery = window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
    if (motionQuery && typeof motionQuery.addEventListener === "function") {
      motionQuery.addEventListener("change", (event) => {
        if (event.matches) sceneSections.forEach(leaveScene);
      });
    }
  }
})();
