"use strict";

{
  const panels = Array.from(document.querySelectorAll("[data-panel]"));
  const navigation = document.getElementById("app-navigation");
  const navigationLinks = Array.from(navigation.querySelectorAll("a"));
  const toggle = document.getElementById("navigation-toggle");
  const desktop = matchMedia("(min-width: 64rem)");
  let mobileMenuOpen = false;

  function updateNavigation() {
    toggle.hidden = desktop.matches;
    toggle.setAttribute("aria-expanded", String(mobileMenuOpen));
    navigation.hidden = !desktop.matches && !mobileMenuOpen;
  }

  function showSection(moveFocus = false) {
    // Use real fragment URLs for reload, Back/Forward and old deep links.
    const target = document.getElementById(location.hash.slice(1));
    const panel = target?.closest("[data-panel]") ?? panels[0];
    for (const section of panels) {
      section.hidden = section !== panel;
    }
    for (const link of navigationLinks) {
      const destination = document.getElementById(link.hash.slice(1));
      if (destination.closest("[data-panel]") === panel) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    }

    mobileMenuOpen = false;
    updateNavigation();

    if (panel === panels[0]) {
      renderHome();
    }

    const nestedTarget = target && target !== panel && panel.contains(target);
    const heading = panel.querySelector("h1, h2");
    const focusTarget = nestedTarget ? target : heading;
    if (moveFocus) {
      if (focusTarget.tabIndex < 0) {
        focusTarget.tabIndex = -1;
      }
      focusTarget.focus({ preventScroll: true });
    }
    if (nestedTarget) {
      target.scrollIntoView();
    } else if (moveFocus) {
      window.scrollTo(0, 0);
    }
  }

  toggle.addEventListener("click", () => {
    mobileMenuOpen = !mobileMenuOpen;
    updateNavigation();
  });
  navigation.parentElement.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && mobileMenuOpen) {
      mobileMenuOpen = false;
      updateNavigation();
      toggle.focus();
    }
  });
  desktop.addEventListener("change", () => {
    mobileMenuOpen = false;
    updateNavigation();
  });
  window.addEventListener("hashchange", () => showSection(true));
  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (link && link.hash === location.hash && !event.defaultPrevented &&
        event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      showSection(true);
    }
  });

  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      showSection();
    }
  });
  showSection();
}
