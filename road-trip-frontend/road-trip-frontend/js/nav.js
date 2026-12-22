/* Renders the login/logout area of the navbar. Runs on every page. */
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

/** Injects a subtle, page-specific animated travel-atlas background layer. */
function injectPageBackground() {
  if (document.querySelector(".bg-scene")) return;
  const page = document.body.dataset.page || "browse";
  const bg = document.createElement("div");
  bg.className = `bg-scene bg-${page}`;
  bg.setAttribute("aria-hidden", "true");

  if (page === "browse") {
    // Topographic contour rings + warm drifting atlas glow
    bg.innerHTML = `
      <span class="bg-orb bg-orb-a"></span>
      <span class="bg-orb bg-orb-b"></span>
      <svg class="bg-topo" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice">
        <path d="M-80 180 C 180 60, 420 260, 720 140 S 1060 220, 1280 90" />
        <path d="M-80 280 C 200 150, 460 360, 760 230 S 1090 310, 1280 185" />
        <path d="M-80 390 C 220 250, 490 460, 790 330 S 1110 410, 1280 290" />
        <path d="M-80 510 C 240 370, 520 560, 820 440 S 1120 510, 1280 410" />
        <path d="M-80 620 C 260 490, 540 660, 860 550 S 1140 610, 1280 530" />
      </svg>`;
  } else if (page === "create") {
    // Faint planning grid + animated dashed route curving across the canvas
    bg.innerHTML = `
      <span class="bg-orb bg-orb-a"></span>
      <svg class="bg-route-sketch" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
        <path class="route-dash" d="M-40 620 C 200 500, 320 200, 590 300 S 940 520, 1240 160" />
        <circle class="route-pulse" cx="320" cy="330" r="6" />
        <circle class="route-pulse delay-1" cx="760" cy="380" r="6" />
      </svg>`;
  } else if (page === "detail") {
    // Calm atmospheric wash + slowly turning minimalist compass rose watermark
    bg.innerHTML = `
      <span class="bg-orb bg-orb-a"></span>
      <span class="bg-orb bg-orb-b"></span>
      <svg class="bg-compass" viewBox="0 0 200 200">
        <circle cx="100" cy="100" r="88" />
        <circle cx="100" cy="100" r="64" stroke-dasharray="4 6" />
        <polygon points="100,16 112,100 100,184 88,100" />
        <polygon points="16,100 100,88 184,100 100,112" />
      </svg>`;
  } else if (page === "my-trips") {
    // Soft diagonal journal wash + gently floating waypoint dots
    bg.innerHTML = `
      <span class="bg-orb bg-orb-a"></span>
      <span class="bg-orb bg-orb-b"></span>
      <span class="bg-float-pin p1"></span>
      <span class="bg-float-pin p2"></span>
      <span class="bg-float-pin p3"></span>
      <span class="bg-float-pin p4"></span>`;
  } else if (page === "auth") {
    // Calm horizon glow + subtle moving road center-line along the bottom
    bg.innerHTML = `
      <span class="bg-orb bg-orb-center"></span>
      <div class="bg-road-strip"><span class="bg-road-dashes"></span></div>`;
  } else if (page === "diagnostics") {
    // Subtle radar pulse grid
    bg.innerHTML = `<span class="bg-radar"></span>`;
  }

  document.body.prepend(bg);
}

document.addEventListener("DOMContentLoaded", () => {
  injectPageBackground();
  renderNavAuth();
  if (window.lucide) lucide.createIcons(); // paints any static data-lucide icons already in the HTML
});
