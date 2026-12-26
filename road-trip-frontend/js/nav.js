/* Shared navbar auth state, HTML-escape helpers, and smooth scroll-flow motion. */
function renderNavAuth() {
  const el = document.getElementById("nav-auth");
  if (!el) return;

  if (isLoggedIn()) {
    const user = getUser();
    el.innerHTML = `
      <span>Hi, ${escapeHtml(user?.name ?? "traveler")}</span>
      <a href="my-trips.html" class="btn btn-secondary btn-sm">My trips</a>
      <button id="logout-btn" class="btn btn-text btn-sm">Log out</button>
    `;
    document.getElementById("logout-btn").addEventListener("click", () => {
      clearSession();
      window.location.href = "index.html";
    });
  } else {
    el.innerHTML = `
      <a href="login.html" class="btn btn-text btn-sm">Log in</a>
      <a href="register.html" class="btn btn-primary btn-sm">Sign up</a>
    `;
  }
}

/** Minimal HTML-escaping for any text we insert via innerHTML. */
function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

/** Shows a message in an .alert box (error or success variant). */
function showAlert(el, message, type = "error") {
  el.textContent = message;
  el.className = "alert alert-" + type;
  el.style.display = "block";
}

/** Smooth scroll-reveal animations using IntersectionObserver (GPU-friendly). */
function initScrollReveal() {
  const nodes = document.querySelectorAll(".scroll-reveal");
  if (!nodes.length) return;
  if (!("IntersectionObserver" in window)) {
    nodes.forEach((n) => n.classList.add("visible"));
    return;
  }
  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14, rootMargin: "0px 0px -40px 0px" }
  );
  nodes.forEach((n) => obs.observe(n));
}

/** Transitions transparent hero navbar to frosted stone bar + subtle hero parallax on scroll. */
function initHeroScrollEffects() {
  const navbar = document.querySelector(".navbar");
  const heroMedia = document.querySelector(".hero-bg-media");
  const hasHeroNav = document.body.classList.contains("has-hero-nav");
  if (!hasHeroNav && !heroMedia) return;

  const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let ticking = false;

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY || 0;
      if (hasHeroNav && navbar) {
        navbar.classList.toggle("scrolled", y > 48);
      }
      if (heroMedia && !prefersReduced && y < window.innerHeight * 1.2) {
        heroMedia.style.transform = y > 2 ? `translate3d(0, ${y * 0.18}px, 0) scale(1.04)` : "";
      }
      ticking = false;
    });
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

function initCrashGuardAndNetworkBanner() {
  window.addEventListener("error", (ev) => {
    console.warn("Recovered from UI error:", ev.message || ev.error);
  });
  window.addEventListener("unhandledrejection", (ev) => {
    console.warn("Recovered from async error:", ev.reason);
  });

  let banner = null;
  function showNetBanner(text, kind) {
    if (!banner) {
      banner = document.createElement("div");
      banner.className = "net-status-banner";
      banner.setAttribute("role", "status");
      document.body.appendChild(banner);
    }
    banner.textContent = text;
    banner.className = `net-status-banner is-visible is-${kind}`;
  }
  function hideNetBanner() {
    if (banner) banner.classList.remove("is-visible");
  }

  window.addEventListener("offline", () => {
    showNetBanner("You're offline — reconnect to load or save trips.", "offline");
  });
  window.addEventListener("online", () => {
    showNetBanner("Back online.", "online");
    setTimeout(hideNetBanner, 2500);
  });
  if (navigator.onLine === false) {
    showNetBanner("You're offline — reconnect to load or save trips.", "offline");
  }
}

function initPasswordToggles() {
  document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-toggle-password");
      const input = document.getElementById(targetId);
      if (!input) return;
      const reveal = input.type === "password";
      input.type = reveal ? "text" : "password";
      btn.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
      btn.title = reveal ? "Hide password" : "Show password";
      btn.innerHTML = `<svg data-lucide="${reveal ? "eye-off" : "eye"}"></svg>`;
      if (window.lucide) lucide.createIcons();
    });
  });
}

function initBackToTopButton() {
  if (document.getElementById("back-to-top-btn")) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = "back-to-top-btn";
  btn.className = "back-to-top-btn";
  btn.title = "Back to top";
  btn.setAttribute("aria-label", "Back to top");
  btn.innerHTML = `<svg data-lucide="arrow-up"></svg>`;
  btn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  document.body.appendChild(btn);

  const toggle = () => btn.classList.toggle("is-visible", (window.scrollY || 0) > 480);
  window.addEventListener("scroll", toggle, { passive: true });
  toggle();
}

document.addEventListener("DOMContentLoaded", () => {
  initCrashGuardAndNetworkBanner();
  renderNavAuth();
  initScrollReveal();
  initHeroScrollEffects();
  initPasswordToggles();
  initBackToTopButton();
  if (
    typeof wakeBackendSilently === "function" &&
    /(login|register)\.html$/i.test(window.location.pathname)
  ) {
    wakeBackendSilently();
  }
  if (window.lucide) lucide.createIcons();
});
