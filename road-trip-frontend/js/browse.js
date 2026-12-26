/* Browse / home page: 198 curated world road trips, cinema routes,
   worldwide live GPS map, and real community trips from the Spring Boot API. */

let heroMap;
let heroMarkerLayer;
let heroUserMarker = null;
let heroCenteredOnUser = false;
let activeTag = null;

// Curated catalog filter state
let catalogCategory = "";
let catalogRegion = "";
let catalogQuery = "";
let catalogFilmOnly = false;
let catalogSort = "featured";
let catalogShown = 12;
let catalogRenderToken = 0;

function initHeroMap() {
  heroMap = L.map("hero-map", {
    scrollWheelZoom: false,
    attributionControl: true,
    minZoom: 2,
    maxBounds: [[-85, -180], [85, 180]],
    maxBoundsViscosity: 1.0,
  }).setView([20, 78], 4);
  heroMap.attributionControl.setPrefix(false);
  heroMap.attributionControl.setPosition("bottomleft");
  const baseMap = window.getBaseMapConfig();
  L.tileLayer(baseMap.url, baseMap.options).addTo(heroMap);
  heroMarkerLayer = L.layerGroup().addTo(heroMap);
  // Re-measure map on mobile after scroll-reveal & viewport changes so edge tiles fill cleanly
  setTimeout(() => heroMap && heroMap.invalidateSize(), 400);
  setTimeout(() => heroMap && heroMap.invalidateSize(), 1200);
  window.addEventListener("resize", () => heroMap && heroMap.invalidateSize());
  locateUserOnHeroMap(true, false);
}

function locateUserOnHeroMap(centerMap = true, showAlertOnError = true) {
  if (!navigator.geolocation) {
    if (showAlertOnError) alert("Your browser does not support location access.");
    return;
  }
  const btn = document.getElementById("hero-locate-btn");
  if (btn && showAlertOnError) btn.disabled = true;

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      if (btn) btn.disabled = false;
      const here = L.latLng(pos.coords.latitude, pos.coords.longitude);
      const icon = L.divIcon({ className: "user-dot", iconSize: [16, 16], iconAnchor: [8, 8] });
      if (heroUserMarker) heroUserMarker.setLatLng(here);
      else heroUserMarker = L.marker(here, { icon, interactive: false }).addTo(heroMap);

      if (centerMap) {
        if (showAlertOnError) heroMap.flyTo(here, 14, { duration: 0.7 });
        else {
          heroMap.setView(here, 12);
          heroCenteredOnUser = true;
        }
      }
    },
    (err) => {
      if (btn) btn.disabled = false;
      if (showAlertOnError) {
        alert(err.code === 1 ? "Please allow location permission in your browser." : "Could not get your current location.");
      }
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

/* ------------------------------------------------ CURATED 198 CATALOG */

function getFilteredCatalog() {
  const all = window.WAYPOINT_CATALOG || [];
  const q = catalogQuery.trim().toLowerCase();
  const filtered = all.filter((p) => {
    if (catalogCategory && p.category !== catalogCategory) return false;
    if (catalogRegion && p.region !== catalogRegion) return false;
    if (catalogFilmOnly && !p.filmRef) return false;
    if (q) {
      const hay = `${p.title} ${p.startLocation} ${p.endLocation} ${p.region} ${p.categoryLabel} ${p.description} ${p.filmRef || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  if (catalogSort === "days-asc") filtered.sort((a, b) => a.durationDays - b.durationDays);
  else if (catalogSort === "days-desc") filtered.sort((a, b) => b.durationDays - a.durationDays);
  else if (catalogSort === "km-asc") filtered.sort((a, b) => a.totalDistanceKm - b.totalDistanceKm);
  else if (catalogSort === "title-asc") filtered.sort((a, b) => a.title.localeCompare(b.title));
  return filtered;
}

function renderCatalog() {
  const grid = document.getElementById("catalog-grid");
  const countEl = document.getElementById("catalog-count");
  const moreBtn = document.getElementById("catalog-load-more");
  if (!grid) return;

  const list = getFilteredCatalog();
  const visible = list.slice(0, catalogShown);
  const totalAll = (window.WAYPOINT_CATALOG || []).length;
  const statEl = document.getElementById("stat-catalog-count");
  if (statEl && totalAll) statEl.textContent = String(totalAll);

  countEl.textContent = list.length
    ? `Showing ${visible.length} of ${list.length} plan${list.length === 1 ? "" : "s"}`
    : "0 plans match";

  const clearBtn = document.getElementById("catalog-clear-btn");
  if (clearBtn) {
    const hasFilter = Boolean(catalogQuery.trim() || catalogCategory || catalogRegion || catalogFilmOnly || catalogSort !== "featured");
    clearBtn.style.display = hasFilter ? "inline-flex" : "none";
  }

  if (!list.length) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">No curated plans match that filter. Try clearing search, or <a href="create-trip.html">create your own route</a>.</div>`;
    moreBtn.style.display = "none";
    return;
  }

  const token = ++catalogRenderToken;
  grid.innerHTML = visible
    .map(
      (p) => `
      <article class="plan-card" data-plan-id="${p.id}">
        <div class="plan-img-wrap${p.image ? "" : " is-loading"}">
          <img${p.image ? ` src="${escapeHtml(p.image)}" class="is-ready"` : ""} alt="${escapeHtml(p.title)}" loading="lazy" />
          <span class="plan-cat-badge">${escapeHtml(p.categoryLabel)}</span>
          ${p.filmRef ? `<span class="plan-film-badge">${escapeHtml(p.filmRef)}</span>` : ""}
        </div>
        <div class="plan-body">
          <h3>${escapeHtml(p.title)}</h3>
          <div class="plan-route">${escapeHtml(p.startLocation)} &rarr; ${escapeHtml(p.endLocation)}</div>
          <p class="plan-desc">${escapeHtml(p.description)}</p>
          <div class="plan-meta">
            <span>${p.durationDays} days · ${p.totalDistanceKm} km</span>
            <span>Best: ${escapeHtml(p.season)}</span>
          </div>
          <div class="plan-footer">
            <a href="create-trip.html?plan=${p.id}" class="btn btn-primary btn-sm" style="flex:1;">Use this plan</a>
          </div>
        </div>
      </article>`
    )
    .join("");

  if (window.WaypointPhotos) {
    window.WaypointPhotos.resolvePlanPhotos(visible, (planId, url) => {
      if (token !== catalogRenderToken) return;
      const wrap = grid.querySelector(`.plan-card[data-plan-id="${planId}"] .plan-img-wrap`);
      if (!wrap) return;
      const img = wrap.querySelector("img");
      if (!img) return;
      if (img.getAttribute("src") !== url) {
        img.onload = () => {
          img.classList.add("is-ready");
          wrap.classList.remove("is-loading");
        };
        img.onerror = () => wrap.classList.remove("is-loading");
        img.src = url;
      } else {
        img.classList.add("is-ready");
        wrap.classList.remove("is-loading");
      }
    });
  }

  moreBtn.style.display = catalogShown < list.length ? "inline-flex" : "none";
  moreBtn.textContent = "Show more";
}

function renderCatalogCategoryChips() {
  const el = document.getElementById("catalog-cat-chips");
  if (!el) return;
  const labels = window.WAYPOINT_CATALOG_CATEGORIES || {};
  const entries = [["", "All Worlds"], ...Object.entries(labels), ["__film__", "Cinema-Inspired"]];
  el.innerHTML = entries
    .map(([key, label]) => {
      const active = (key === "__film__" && catalogFilmOnly) || (!catalogFilmOnly && key === catalogCategory);
      return `<button type="button" class="chip${active ? " active" : ""}" data-cat="${escapeHtml(key)}">${escapeHtml(label)}</button>`;
    })
    .join("");

  el.querySelectorAll(".chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.cat;
      if (key === "__film__") {
        catalogFilmOnly = true;
        catalogCategory = "";
      } else {
        catalogFilmOnly = false;
        catalogCategory = key;
      }
      catalogShown = 12;
      syncWorldTilesAndSelect();
      renderCatalogCategoryChips();
      renderCatalog();
    });
  });
}

function syncWorldTilesAndSelect() {
  const sel = document.getElementById("hero-category-select");
  if (sel) sel.value = catalogCategory;
  document.querySelectorAll(".world-tile").forEach((t) => {
    t.classList.toggle("active", t.dataset.world === catalogCategory && !catalogFilmOnly);
  });
}

function jumpToCatalog() {
  renderCatalogCategoryChips();
  syncWorldTilesAndSelect();
  renderCatalog();
  document.getElementById("curated-plans").scrollIntoView({ behavior: "smooth" });
}

/* ------------------------------------------- COMMUNITY TRIPS & LIVE MAP */

async function plotTripsOnMap(trips) {
  if (!heroMarkerLayer) return;
  heroMarkerLayer.clearLayers();

  const withDetail = await Promise.allSettled(trips.map((t) => Api.getTrip(t.id)));
  const markers = [];
  withDetail.forEach((result) => {
    if (result.status !== "fulfilled") return;
    const trip = result.value;
    const firstStop = trip.stops && trip.stops[0];
    if (!firstStop) return;
    const marker = L.marker([firstStop.latitude, firstStop.longitude]).addTo(heroMarkerLayer);
    marker.bindPopup(
      `<strong>${escapeHtml(trip.title)}</strong><br>${escapeHtml(trip.startLocation ?? "")} → ${escapeHtml(trip.endLocation ?? "")}<br><a href="trip-detail.html?id=${trip.id}">View trip →</a>`
    );
    markers.push(marker);
  });

  const isFiltered = Boolean(activeTag || catalogQuery);
  if (markers.length && (isFiltered || !heroCenteredOnUser)) {
    const group = L.featureGroup(markers);
    heroMap.fitBounds(group.getBounds().pad(0.3), { maxZoom: 10 });
  }
}

function tripCardHtml(trip) {
  const rating = trip.averageRating ? trip.averageRating.toFixed(1) : "—";
  const tags = (trip.tags || []).map((t) => `<span class="tag-pill">${escapeHtml(t)}</span>`).join("");
  const cover = trip.coverPhotoUrl
    ? `<img class="trip-cover" src="${escapeHtml(trip.coverPhotoUrl)}" alt="${escapeHtml(trip.title)}" loading="lazy" onerror="this.remove()" />`
    : "";
  return `
    <article class="trip-card${cover ? " has-cover" : ""}">
      ${cover}
      <div class="trip-card-body">
        <h3><a href="trip-detail.html?id=${trip.id}">${escapeHtml(trip.title)}</a></h3>
        <div class="route-line">${escapeHtml(trip.startLocation ?? "?")} &rarr; ${escapeHtml(trip.endLocation ?? "?")}</div>
        <div class="tag-list">${tags}</div>
        <div class="trip-meta">
          <span>By ${escapeHtml(trip.ownerName)} &middot; ${trip.durationDays ?? "?"} days</span>
          <span class="rating">&#9733; ${rating}</span>
        </div>
      </div>
    </article>
  `;
}

async function loadTrips(keyword = "", tag = null) {
  const grid = document.getElementById("trip-grid");
  grid.classList.remove("in");
  grid.innerHTML = `<div class="loading-state"><span class="spinner"></span>Loading community trips…</div>`;

  try {
    const page = await Api.browseTrips({ keyword, tag, page: 0, size: 24 });
    const trips = page.content ?? [];
    document.getElementById("results-heading").textContent =
      keyword || tag ? `${trips.length} community trip${trips.length === 1 ? "" : "s"}` : "Community Trips";

    if (!trips.length) {
      if (heroMarkerLayer) heroMarkerLayer.clearLayers();
      grid.innerHTML = `<div class="empty-state">No community trips match yet. Pick a plan above or <a href="create-trip.html">create one</a>.</div>`;
      return;
    }

    grid.innerHTML = trips.map(tripCardHtml).join("");
    requestAnimationFrame(() => requestAnimationFrame(() => grid.classList.add("in")));
    plotTripsOnMap(trips);
  } catch (err) {
    grid.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
  }
}

async function loadTagChips() {
  const el = document.getElementById("tag-chips");
  if (!el) return;
  try {
    const tags = await Api.listTags();
    el.innerHTML = tags
      .map((t) => `<button type="button" class="chip" data-tag="${escapeHtml(t.name)}">${escapeHtml(t.name)}</button>`)
      .join("");
    el.querySelectorAll(".chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const tag = chip.dataset.tag;
        const isActive = chip.classList.contains("active");
        el.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
        activeTag = isActive ? null : tag;
        if (!isActive) chip.classList.add("active");
        loadTrips("", activeTag);
      });
    });
  } catch {
    el.innerHTML = "";
  }
}

document.addEventListener("DOMContentLoaded", () => {
  initHeroMap();
  renderCatalogCategoryChips();
  renderCatalog();
  loadTagChips();
  loadTrips();

  // Hero glass search dock filters the 198 curated trip library directly (does NOT jump to create-trip!)
  document.getElementById("search-form").addEventListener("submit", (e) => {
    e.preventDefault();
    catalogQuery = document.getElementById("keyword-input").value.trim();
    catalogCategory = document.getElementById("hero-category-select").value || "";
    catalogFilmOnly = false;
    catalogShown = 12;
    document.getElementById("catalog-search").value = catalogQuery;
    jumpToCatalog();
    // Also filter community trips silently if a keyword matches
    loadTrips(catalogQuery, null);
  });

  // Inline catalog search & region dropdown
  document.getElementById("catalog-search").addEventListener("input", (e) => {
    catalogQuery = e.target.value;
    catalogShown = 12;
    renderCatalog();
  });
  document.getElementById("catalog-region").addEventListener("change", (e) => {
    catalogRegion = e.target.value;
    catalogShown = 12;
    renderCatalog();
  });
  document.getElementById("catalog-sort").addEventListener("change", (e) => {
    catalogSort = e.target.value;
    catalogShown = 12;
    renderCatalog();
  });
  const catalogClearBtn = document.getElementById("catalog-clear-btn");
  if (catalogClearBtn) {
    catalogClearBtn.addEventListener("click", () => {
      catalogQuery = "";
      catalogCategory = "";
      catalogRegion = "";
      catalogFilmOnly = false;
      catalogSort = "featured";
      catalogShown = 12;
      document.getElementById("catalog-search").value = "";
      document.getElementById("catalog-region").value = "";
      document.getElementById("catalog-sort").value = "featured";
      document.getElementById("keyword-input").value = "";
      syncWorldTilesAndSelect();
      renderCatalogCategoryChips();
      renderCatalog();
    });
  }
  document.getElementById("catalog-load-more").addEventListener("click", () => {
    catalogShown += 18;
    renderCatalog();
  });

  // Wilderness world tiles filter the catalog
  document.querySelectorAll(".world-tile").forEach((tile) => {
    tile.addEventListener("click", () => {
      catalogCategory = tile.dataset.world;
      catalogFilmOnly = false;
      catalogQuery = "";
      document.getElementById("catalog-search").value = "";
      catalogShown = 12;
      jumpToCatalog();
    });
  });

  // Cinema cards filter the matching film route
  document.querySelectorAll(".cinema-card[data-film-search]").forEach((card) => {
    card.addEventListener("click", () => {
      catalogQuery = card.dataset.filmSearch;
      catalogCategory = "";
      catalogFilmOnly = true;
      document.getElementById("catalog-search").value = catalogQuery;
      catalogShown = 12;
      jumpToCatalog();
    });
  });
  document.getElementById("filter-cinema-link").addEventListener("click", (e) => {
    e.preventDefault();
    catalogQuery = "";
    catalogCategory = "";
    catalogFilmOnly = true;
    document.getElementById("catalog-search").value = "";
    catalogShown = 16;
    jumpToCatalog();
  });

  const heroLocateBtn = document.getElementById("hero-locate-btn");
  if (heroLocateBtn) {
    heroLocateBtn.addEventListener("click", () => locateUserOnHeroMap(true, true));
  }
});
