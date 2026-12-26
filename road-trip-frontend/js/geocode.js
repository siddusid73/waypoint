/* ==========================================================================
   GEOCODE - worldwide place search via Photon (https://photon.komoot.io),
   a free, keyless, OpenStreetMap-based geocoder built for search-as-you-type.

   Why not Nominatim? Its public usage policy forbids autocomplete-style
   requests, so a type-ahead box built on it gets throttled or blocked.
   Photon is designed for exactly this use. Fair-use applies: we debounce
   requests (see attachGeocodeAutocomplete) and never fire on every keystroke.
   Data (c) OpenStreetMap contributors.
   ========================================================================== */
const PHOTON_BASE = "https://photon.komoot.io/api/";

/** Builds a readable one-line label from a Photon feature's properties. */
function photonLabel(p) {
  const street = p.street ? (p.housenumber ? p.housenumber + " " + p.street : p.street) : null;
  const parts = [p.name || street, p.district, p.city, p.state, p.country].filter(Boolean);
  // drop consecutive duplicates (e.g. "Paris, Paris, France")
  return parts.filter((part, i) => part !== parts[i - 1]).join(", ");
}

/** Small fetch helper with a timeout so blocked endpoints fail fast instead of hanging 20+ seconds. */
async function geocodeFetch(url, ms = 4000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Searches for a place name anywhere in the world.
 * Priority: Geoapify (if key set) -> LocationIQ (if key set) -> Photon (keyless).
 * Returns [{ displayName, lat, lon, type }]. THROWS if all active providers fail.
 */
async function geocodeSearch(query, limit = 6) {
  if (!query || query.trim().length < 2) return [];
  const q = query.trim();
  const cfg = window.WAYPOINT_CONFIG || {};

  // 1) Geoapify autocomplete (fast, reliable when configured in js/config.js)
  if (cfg.GEOAPIFY_API_KEY) {
    try {
      const p = new URLSearchParams({ text: q, limit: String(limit), apiKey: cfg.GEOAPIFY_API_KEY });
      const r = await geocodeFetch(`https://api.geoapify.com/v1/geocode/autocomplete?${p.toString()}`, 5000);
      if (r.ok) {
        const data = await r.json();
        return (data.features || []).map((f) => ({
          displayName: f.properties.formatted || f.properties.name || "Unnamed place",
          lon: f.geometry.coordinates[0],
          lat: f.geometry.coordinates[1],
          type: f.properties.result_type || "place",
        }));
      }
    } catch (err) {
      console.warn("Geoapify search failed, falling back:", err);
    }
  }

  // 2) LocationIQ autocomplete (fast, reliable when configured in js/config.js)
  if (cfg.LOCATIONIQ_API_KEY) {
    try {
      const p = new URLSearchParams({ key: cfg.LOCATIONIQ_API_KEY, q, limit: String(limit) });
      const r = await geocodeFetch(`https://api.locationiq.com/v1/autocomplete?${p.toString()}`, 5000);
      if (r.ok) {
        const data = await r.json();
        return (data || []).map((item) => ({
          displayName: item.display_name,
          lat: Number(item.lat),
          lon: Number(item.lon),
          type: item.type || "place",
        }));
      }
    } catch (err) {
      console.warn("LocationIQ search failed, falling back:", err);
    }
  }

  // 3) TomTom Search autocomplete (fast, reliable when TOMTOM_API_KEY is set in js/config.js)
  const providerErrors = [];
  if (cfg.TOMTOM_API_KEY) {
    const tomTomEndpoints = [
      `https://api.tomtom.com/search/2/search/${encodeURIComponent(q)}.json?key=${encodeURIComponent(cfg.TOMTOM_API_KEY)}&limit=${limit}&typeahead=true&language=en-US`,
      `https://api.tomtom.com/search/2/geocode/${encodeURIComponent(q)}.json?key=${encodeURIComponent(cfg.TOMTOM_API_KEY)}&limit=${limit}`,
    ];
    for (const url of tomTomEndpoints) {
      try {
        const r = await geocodeFetch(url, 5000);
        if (r.ok) {
          const data = await r.json();
          const mapped = (data.results || [])
            .filter((item) => item.position)
            .map((item) => ({
              displayName:
                (item.poi && item.poi.name ? item.poi.name + ", " : "") +
                ((item.address && item.address.freeformAddress) || q),
              lat: Number(item.position.lat),
              lon: Number(item.position.lon),
              type: item.type || "place",
            }));
          if (mapped.length) return mapped;
        } else {
          providerErrors.push(`TomTom HTTP ${r.status}`);
          console.warn("TomTom search non-OK:", r.status, url.split("?")[0]);
        }
      } catch (err) {
        providerErrors.push(`TomTom: ${err.name === "AbortError" ? "timeout" : err.message}`);
        console.warn("TomTom search failed, falling back:", err);
      }
    }
  }

  // 4) Photon (free, keyless OpenStreetMap autocomplete)
  try {
    const params = new URLSearchParams({ q, limit: String(limit), lang: "en" });
    const response = await geocodeFetch(`${PHOTON_BASE}?${params.toString()}`, 3000);
    if (!response.ok) {
      providerErrors.push(`Photon HTTP ${response.status}`);
    } else {
      const data = await response.json();
      return (data.features || [])
        .filter((f) => f.geometry && f.geometry.coordinates)
        .map((f) => ({
          displayName: photonLabel(f.properties) || "Unnamed place",
          lon: f.geometry.coordinates[0], // GeoJSON order is [lon, lat]
          lat: f.geometry.coordinates[1],
          type: f.properties.osm_value || f.properties.osm_key || "place",
        }));
    }
  } catch (err) {
    providerErrors.push(`Photon: ${err.name === "AbortError" ? "timeout" : err.message}`);
  }

  throw new Error(providerErrors.length ? providerErrors.join(" | ") : "All place search providers failed");
}

/** Explicit single-click/Enter fallback via OpenStreetMap Nominatim (never per keystroke). */
async function nominatimSearch(query, limit = 6) {
  const params = new URLSearchParams({
    q: query.trim(),
    format: "jsonv2",
    limit: String(limit),
  });
  const response = await geocodeFetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, 8000);
  if (!response.ok) throw new Error("Nominatim returned HTTP " + response.status);
  const data = await response.json();
  return (data || []).map((item) => ({
    displayName: item.display_name,
    lat: Number(item.lat),
    lon: Number(item.lon),
    type: item.type || "place",
  }));
}

/**
 * Attaches worldwide-search autocomplete to a text input. Shows a dropdown
 * of matches as the user types (debounced) and calls onSelect(result) when
 * they click one.
 */
function attachGeocodeAutocomplete(inputEl, listEl, onSelect) {
  let debounceTimer = null;
  let currentResults = [];

  async function runFallbackSearch(query) {
    listEl.innerHTML = `<div class="autocomplete-item" style="color:var(--sage);cursor:default;"><span class="spinner"></span>Searching OpenStreetMap…</div>`;
    listEl.classList.add("open");
    try {
      currentResults = await nominatimSearch(query);
      renderList();
    } catch (fallbackErr) {
      listEl.innerHTML = `<div class="autocomplete-item" style="color:var(--danger);cursor:default;">
        Search is unavailable right now (${escapeHtml(fallbackErr.message)}). You can still click the map directly.
      </div>`;
    }
  }

  // Pressing Escape closes dropdown; Enter triggers an explicit OpenStreetMap Nominatim search (policy-friendly)
  inputEl.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      clearTimeout(debounceTimer);
      listEl.classList.remove("open");
      return;
    }
    if (e.key === "Enter") {
      const query = inputEl.value.trim();
      if (query.length >= 2) {
        e.preventDefault();
        clearTimeout(debounceTimer);
        runFallbackSearch(query);
      }
    }
  });

  inputEl.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    const query = inputEl.value.trim();
    if (query.length < 2) {
      listEl.classList.remove("open");
      return;
    }
    debounceTimer = setTimeout(async () => {
      listEl.innerHTML = `<div class="autocomplete-item" style="color:var(--sage);cursor:default;"><span class="spinner"></span>Searching…</div>`;
      listEl.classList.add("open");
      try {
        currentResults = await geocodeSearch(query);
        renderList();
      } catch (err) {
        console.warn("Photon search failed, offering Nominatim button:", err);
        listEl.innerHTML = `<div class="autocomplete-item fallback-search-btn" style="color:var(--pine);font-weight:600;">
          <svg data-lucide="search"></svg><span>Search "${escapeHtml(query)}" on OpenStreetMap (or press Enter)</span>
        </div>`;
        if (window.lucide) lucide.createIcons();
        listEl.classList.add("open");
        listEl.querySelector(".fallback-search-btn").addEventListener("click", () => runFallbackSearch(query));
      }
    }, 400); // debounce - avoid hammering the free public endpoint
  });

  function renderList() {
    if (!currentResults.length) {
      listEl.innerHTML = `<div class="autocomplete-item" style="color:var(--sage);cursor:default;">No matches found</div>`;
      listEl.classList.add("open");
      return;
    }
    listEl.innerHTML = currentResults
      .map(
        (r, i) => `<div class="autocomplete-item" data-idx="${i}">
          <svg data-lucide="map-pin"></svg><span>${escapeHtml(r.displayName)}</span>
        </div>`
      )
      .join("");
    if (window.lucide) lucide.createIcons();
    listEl.classList.add("open");

    listEl.querySelectorAll(".autocomplete-item[data-idx]").forEach((item) => {
      item.addEventListener("click", () => {
        const result = currentResults[Number(item.dataset.idx)];
        listEl.classList.remove("open");
        onSelect(result);
      });
    });
  }

  document.addEventListener("click", (e) => {
    if (!inputEl.contains(e.target) && !listEl.contains(e.target)) {
      listEl.classList.remove("open");
    }
  });
}

/**
 * Single-shot place lookup for pre-filling a curated plan on the map.
 * Tries fast providers first, falls back to Nominatim (never per keystroke),
 * and retries without "& ..." if a combined name returns no match.
 */
async function geocodePlaceOnce(query) {
  if (!query || query.trim().length < 2) return null;
  const candidates = [query.trim()];
  if (query.includes("&")) {
    candidates.push(query.split("&")[0].trim() + (query.includes(",") ? "," + query.split(",").slice(1).join(",") : ""));
  }

  for (const candidate of candidates) {
    try {
      const fast = await geocodeSearch(candidate, 1);
      if (fast && fast.length) return fast[0];
    } catch { /* fall back to Nominatim */ }
    try {
      const nom = await nominatimSearch(candidate, 1);
      if (nom && nom.length) return nom[0];
    } catch { /* try next candidate */ }
  }
  return null;
}

/**
 * Converts (lat, lon) into a readable place name.
 * Tries Photon first, then Nominatim (single click only, NOT autocomplete).
 * If both fail, falls back to formatted coordinates so the button always works.
 */
async function reverseGeocode(lat, lon) {
  // 1) Try Photon reverse (fast 4s timeout)
  try {
    const r = await geocodeFetch(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lon}&lang=en`, 4000);
    if (r.ok) {
      const data = await r.json();
      const first = data.features && data.features[0];
      if (first && first.properties) {
        const label = photonLabel(first.properties);
        if (label) return label;
      }
    }
  } catch (err) {
    console.warn("Photon reverse failed:", err);
  }

  // 2) Fallback: OpenStreetMap Nominatim (single user click = OK under fair-use)
  try {
    const r = await geocodeFetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`,
      8000
    );
    if (r.ok) {
      const data = await r.json();
      if (data.display_name) return data.display_name;
    }
  } catch (err) {
    console.warn("Nominatim reverse failed:", err);
  }

  // 3) Final fallback: raw coordinates (never fails!)
  return `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
}

/**
 * Asks the browser for the user's GPS position and returns { lat, lon }.
 * Wraps the callback-based Geolocation API in a Promise so we can use await.
 */
function getCurrentBrowserLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Your browser does not support location access."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      (err) => {
        if (err.code === 1) reject(new Error("Location permission was denied."));
        else if (err.code === 2) reject(new Error("Could not determine your location."));
        else reject(new Error("Location request timed out. Try again."));
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
}