/* Trip detail page: route map, stops, comments, ratings, owner actions, nearby places. */

let detailMap = null;
let routeLineLayer = null;
let stopPinsLayer = null;
let nearbyMarkerLayer = null;
let currentTrip = null;
let activeNearbyCategory = null;
let liveWatchId = null;
let liveUserMarker = null;
let lastUserLatLng = null;
let routeSteps = [];
let voiceEnabled = false;
let lastSpokenStepIdx = -1;
let isNavigating = false;
let autoFollowUser = true;
let fullRouteBounds = null;
let routeCoords = [];
let currentHeading = 0;
let quickAddOpen = false;
let quickPendingLatLng = null;
let quickPendingMarker = null;
let trafficLayer = null;
let trafficEnabled = false;
let dragSourceIdx = null;

function getTripIdFromUrl() {
  return new URLSearchParams(window.location.search).get("id");
}

/**
 * Draws the map. Tries a REAL driving route via OSRM first (follows actual
 * roads); if that's unavailable (offline, <2 stops, no road connection) it
 * falls back to a straight dashed line so the page still works.
 */
async function drawTripRoute(stops) {
  if (!stopPinsLayer || !routeLineLayer) return;
  stopPinsLayer.clearLayers();
  routeLineLayer.clearLayers();

  if (!stops.length) return;

  stops.forEach((stop) => {
    const firstPhoto = (stop.photos && stop.photos[0] && stop.photos[0].url) || (stop.photoUrls && stop.photoUrls[0]);
    const shortName = String(stop.name || "").split(",")[0].trim();
    const icon = firstPhoto
      ? L.divIcon({
          className: "",
          html: `<div class="photo-marker is-stop">
            <div class="photo-marker-frame"><img src="${escapeHtml(firstPhoto)}" alt="${escapeHtml(shortName)}" onerror="this.parentElement.style.display='none'" /></div>
            <div class="photo-marker-pointer"></div>
            <div class="photo-marker-name">${escapeHtml(shortName)}</div>
          </div>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        })
      : L.divIcon({
          className: "",
          html: `<div class="photo-marker is-stop">
            <div class="photo-marker-dot"></div>
            <div class="photo-marker-name">${escapeHtml(shortName)}</div>
          </div>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        });
    L.marker([stop.latitude, stop.longitude], { icon }).addTo(stopPinsLayer);
  });

  const straightLatLngs = stops.map((s) => [s.latitude, s.longitude]);
  const routeInfoEl = document.getElementById("route-info-wrap");

  if (stops.length >= 2) {
    const route = await calculateDrivingRoute(stops);
    if (route) {
      L.polyline(route.coordinates, { color: "#a8512f", weight: 4, opacity: 0.85 }).addTo(routeLineLayer);
      fullRouteBounds = L.latLngBounds(route.coordinates);
      detailMap.fitBounds(fullRouteBounds, {
        paddingTopLeft: [72, 108],
        paddingBottomRight: [72, 36],
      });
      routeInfoEl.innerHTML = `
        <div class="route-info-badge">
          <span class="seg"><svg data-lucide="route"></svg>Real driving route: <strong>${route.distanceKm} km</strong></span>
          <span class="seg"><svg data-lucide="clock"></svg>~<strong>${formatDuration(route.durationMin)}</strong> driving</span>
        </div>`;
      routeSteps = route.steps || [];
      routeCoords = route.coordinates || [];
      updateFuelDistance(route.distanceKm);
      if (window.lucide) lucide.createIcons();
      return;
    }
  }

  // Fallback: no route service response - draw a straight dashed line instead.
  L.polyline(straightLatLngs, { color: "#a8512f", weight: 3, dashArray: "6 6" }).addTo(routeLineLayer);
  fullRouteBounds = L.latLngBounds(straightLatLngs);
  detailMap.fitBounds(fullRouteBounds, {
    paddingTopLeft: [72, 108],
    paddingBottomRight: [72, 36],
  });
  if (stops.length >= 2) {
    routeInfoEl.innerHTML = `<p class="field-hint">Couldn't reach the live routing service — showing a straight-line preview instead.</p>`;
  } else {
    routeInfoEl.innerHTML = "";
  }
}

async function renderMap(stops) {
  detailMap = L.map("detail-map", { attributionControl: true, minZoom: 2, maxBounds: [[-85, -180], [85, 180]], maxBoundsViscosity: 1.0 }).setView([20, 10], 2);
  detailMap.attributionControl.setPrefix(false);
  detailMap.attributionControl.setPosition("bottomleft");
  const baseMap = window.getBaseMapConfig();
  L.tileLayer(baseMap.url, baseMap.options).addTo(detailMap);
  routeLineLayer = L.layerGroup().addTo(detailMap);
  stopPinsLayer = L.layerGroup().addTo(detailMap);
  nearbyMarkerLayer = L.layerGroup().addTo(detailMap);

  await drawTripRoute(stops);
}

/* ------------------------------------------------------ TURN-BY-TURN & VOICE */

function speakText(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "en-US";
  utter.rate = 1.0;
  window.speechSynthesis.speak(utter);
}

function computeBearing(lat1, lng1, lat2, lng2) {
  const toRad = Math.PI / 180;
  const dLng = (lng2 - lng1) * toRad;
  const y = Math.sin(dLng) * Math.cos(lat2 * toRad);
  const x =
    Math.cos(lat1 * toRad) * Math.sin(lat2 * toRad) -
    Math.sin(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/** Smoothly rotates the map in the direction of travel ("heading-up", like Google Maps). */
function applyMapRotation(headingDeg, active) {
  const mapEl = document.getElementById("detail-map");
  if (!mapEl) return;
  if (active && headingDeg != null && !Number.isNaN(headingDeg)) {
    currentHeading = headingDeg;
    mapEl.classList.add("nav-rotating");
    mapEl.style.transform = `scale(1.88) rotate(${-headingDeg}deg)`;
  } else {
    currentHeading = 0;
    mapEl.classList.remove("nav-rotating");
    mapEl.style.transform = "";
  }
}

function makeNavArrowIcon(angleDeg = 0) {
  // Always rotate the arrow by the true compass heading:
  // - In heading-up mode, map rotates -headingDeg, so (-headingDeg + headingDeg = 0deg = straight UP!)
  // - In north-up mode (when panning manually), map is 0deg, so arrow points in the true travel direction!
  return L.divIcon({
    className: "",
    html: `<div class="nav-arrow" style="transform:rotate(${angleDeg}deg);"></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function renderVoiceButtonState() {
  const voiceBtn = document.getElementById("voice-toggle-btn");
  if (!voiceBtn) return;
  voiceBtn.classList.toggle("active", voiceEnabled);
  voiceBtn.innerHTML = `<svg data-lucide="${voiceEnabled ? "volume-2" : "volume-x"}"></svg>`;
  if (window.lucide) lucide.createIcons();
}

function getInitialRouteHeading(here) {
  if (routeCoords.length >= 2) {
    // Find the first route point slightly ahead of the user
    const target = routeCoords[Math.min(3, routeCoords.length - 1)];
    return computeBearing(here.lat, here.lng, target[0], target[1]);
  }
  if (routeSteps.length && routeSteps[0].lat != null) {
    return computeBearing(here.lat, here.lng, routeSteps[0].lat, routeSteps[0].lng);
  }
  return 0;
}

function renderTurnDirections(_steps) {
  // Full scrollable list removed per user request — next turn shows live inside the top HUD banner!
}

function updateNavHud(instruction, meta) {
  const insEl = document.getElementById("nav-hud-instruction");
  const metaEl = document.getElementById("nav-hud-meta");
  if (insEl) insEl.textContent = instruction;
  if (metaEl) metaEl.textContent = meta;
}

function updateNavButtonsUi() {
  const startBtn = document.getElementById("nav-start-btn");
  const recenterBtn = document.getElementById("nav-recenter-btn");
  const restartBtn = document.getElementById("nav-restart-btn");
  const exitBtn = document.getElementById("nav-exit-btn");
  const hud = document.getElementById("nav-hud");
  const locateBtn = document.getElementById("detail-locate-btn");

  if (startBtn) startBtn.style.display = isNavigating ? "none" : "inline-flex";
  if (recenterBtn) recenterBtn.style.display = isNavigating && !autoFollowUser ? "inline-flex" : "none";
  if (restartBtn) restartBtn.style.display = isNavigating ? "inline-flex" : "none";
  if (exitBtn) exitBtn.style.display = isNavigating ? "inline-flex" : "none";
  if (hud) hud.style.display = isNavigating ? "flex" : "none";
  if (locateBtn) locateBtn.classList.toggle("tracking", isNavigating);
}

/** Recalculates driving route from the user's current GPS position to the trip destination. */
async function restartRouteFromCurrentPosition() {
  if (!currentTrip || !currentTrip.stops.length) return;
  if (!lastUserLatLng) {
    updateNavHud("Waiting for GPS…", "Allow location permission to reroute from where you are.");
    return;
  }
  const dest = currentTrip.stops[currentTrip.stops.length - 1];
  updateNavHud("Recalculating route…", "Finding best road from your current location");

  const route = await calculateDrivingRoute([
    { latitude: lastUserLatLng.lat, longitude: lastUserLatLng.lng },
    { latitude: dest.latitude, longitude: dest.longitude },
  ]);

  if (!route) {
    updateNavHud("Could not recalculate route", "Check your connection and try Restart again.");
    return;
  }

  routeLineLayer.clearLayers();
  L.polyline(route.coordinates, { color: "#2563eb", weight: 5, opacity: 0.9 }).addTo(routeLineLayer);
  routeSteps = route.steps || [];
  routeCoords = route.coordinates || [];
  lastSpokenStepIdx = -1;

  const firstStep = routeSteps[0];
  updateNavHud(
    firstStep ? firstStep.instruction : "Head toward destination",
    `${route.distanceKm} km remaining · ~${formatDuration(route.durationMin)}`
  );
  if (voiceEnabled && firstStep) speakText(`Route restarted. ${firstStep.instruction}.`);
  autoFollowUser = true;
  const heading = getInitialRouteHeading(lastUserLatLng);
  detailMap.flyTo(lastUserLatLng, 16, { duration: 0.6 });
  applyMapRotation(heading, true);
  if (liveUserMarker) liveUserMarker.setIcon(makeNavArrowIcon(heading));
  updateNavButtonsUi();
}

function stopNavigation() {
  isNavigating = false;
  autoFollowUser = true;
  lastSpokenStepIdx = -1;
  if (liveWatchId !== null) {
    navigator.geolocation.clearWatch(liveWatchId);
    liveWatchId = null;
  }
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  applyMapRotation(0, false);
  if (liveUserMarker && lastUserLatLng) {
    const dotIcon = L.divIcon({ className: "user-dot", iconSize: [16, 16], iconAnchor: [8, 8] });
    liveUserMarker.setIcon(dotIcon);
  }
  if (currentTrip && currentTrip.stops) {
    drawTripRoute(currentTrip.stops);
  } else if (fullRouteBounds && detailMap) {
    detailMap.fitBounds(fullRouteBounds);
  }
  updateNavButtonsUi();
}

function startNavigation() {
  if (!navigator.geolocation) {
    alert("Your browser does not support location tracking.");
    return;
  }
  isNavigating = true;
  autoFollowUser = true;
  lastSpokenStepIdx = -1;
  updateNavHud(
    routeSteps[0] ? routeSteps[0].instruction : "Finding your position…",
    "Live GPS tracking active · rotating to your direction"
  );
  updateNavButtonsUi();

  if (liveWatchId !== null) navigator.geolocation.clearWatch(liveWatchId);
  let firstFix = true;
  let prevLatLng = lastUserLatLng;
  liveWatchId = navigator.geolocation.watchPosition(
    (pos) => {
      const here = L.latLng(pos.coords.latitude, pos.coords.longitude);

      // Use GPS heading when available; otherwise compute bearing from movement or route start
      let heading = pos.coords.heading;
      if (heading == null || Number.isNaN(heading)) {
        if (prevLatLng && haversineKm(prevLatLng.lat, prevLatLng.lng, here.lat, here.lng) > 0.004) {
          heading = computeBearing(prevLatLng.lat, prevLatLng.lng, here.lat, here.lng);
        } else if (firstFix) {
          heading = getInitialRouteHeading(here);
        } else {
          heading = currentHeading;
        }
      }
      prevLatLng = here;
      lastUserLatLng = here;

      const arrowIcon = makeNavArrowIcon(heading);
      if (liveUserMarker) {
        liveUserMarker.setLatLng(here);
        liveUserMarker.setIcon(arrowIcon);
      } else {
        liveUserMarker = L.marker(here, { icon: arrowIcon, interactive: false }).addTo(detailMap);
      }

      if (firstFix) {
        detailMap.flyTo(here, 16, { duration: 0.7 });
        firstFix = false;
        // If user is far (>1 km) from the trip's first stop, auto-draw a blue route from right here!
        if (currentTrip && currentTrip.stops.length) {
          const s0 = currentTrip.stops[0];
          if (haversineKm(here.lat, here.lng, s0.latitude, s0.longitude) > 1.0) {
            restartRouteFromCurrentPosition();
          }
        }
      } else if (autoFollowUser) {
        detailMap.panTo(here, { animate: true, duration: 0.4 });
      }

      if (autoFollowUser) {
        applyMapRotation(heading, true);
      }

      // Update HUD & speak the upcoming turn when close to a maneuver
      if (routeSteps.length) {
        for (let i = lastSpokenStepIdx + 1; i < routeSteps.length; i++) {
          const s = routeSteps[i];
          if (s.lat == null || s.lng == null) continue;
          const distKm = haversineKm(here.lat, here.lng, s.lat, s.lng);
          if (distKm <= 0.15) {
            lastSpokenStepIdx = i;
            updateNavHud(s.instruction, `In ${formatStepDistance(Math.round(distKm * 1000))}`);
            if (voiceEnabled) speakText(s.instruction);
            break;
          }
        }
      }
    },
    () => {
      alert("Could not track your location. Please allow location permission.");
      stopNavigation();
    },
    { enableHighAccuracy: true, maximumAge: 2000 }
  );
}

/** Wires Start / Re-center / Restart / Exit, voice toggle, and floating GPS button. */
function setupLiveTrackingButton() {
  const controls = document.getElementById("nav-controls");
  const startBtn = document.getElementById("nav-start-btn");
  const recenterBtn = document.getElementById("nav-recenter-btn");
  const restartBtn = document.getElementById("nav-restart-btn");
  const exitBtn = document.getElementById("nav-exit-btn");
  const voiceBtn = document.getElementById("voice-toggle-btn");
  const locateBtn = document.getElementById("detail-locate-btn");
  if (!detailMap || !controls) return;

  controls.style.display = "flex";
  renderVoiceButtonState();

  if (voiceBtn) {
    voiceBtn.addEventListener("click", () => {
      voiceEnabled = !voiceEnabled;
      renderVoiceButtonState();
      if (voiceEnabled && routeSteps[0]) {
        speakText(`Voice guidance on. ${routeSteps[0].instruction}.`);
      } else if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    });
  }

  // If the user drags the map manually during navigation, pause follow, un-rotate to north-up, and show Re-center!
  detailMap.on("dragstart", () => {
    if (isNavigating) {
      autoFollowUser = false;
      applyMapRotation(0, false);
      if (liveUserMarker) liveUserMarker.setIcon(makeNavArrowIcon(currentHeading));
      updateNavButtonsUi();
    }
  });

  startBtn.addEventListener("click", startNavigation);

  recenterBtn.addEventListener("click", () => {
    autoFollowUser = true;
    if (lastUserLatLng) {
      detailMap.flyTo(lastUserLatLng, 16, { duration: 0.5 });
      const heading = currentHeading || getInitialRouteHeading(lastUserLatLng);
      applyMapRotation(heading, true);
      if (liveUserMarker) liveUserMarker.setIcon(makeNavArrowIcon(heading));
    }
    updateNavButtonsUi();
  });

  restartBtn.addEventListener("click", restartRouteFromCurrentPosition);
  exitBtn.addEventListener("click", stopNavigation);

  locateBtn.addEventListener("click", () => {
    if (isNavigating) {
      autoFollowUser = true;
      if (lastUserLatLng) {
        detailMap.flyTo(lastUserLatLng, 16, { duration: 0.5 });
        applyMapRotation(currentHeading || getInitialRouteHeading(lastUserLatLng), true);
        if (liveUserMarker) liveUserMarker.setIcon(makeNavArrowIcon(currentHeading));
      }
      updateNavButtonsUi();
      return;
    }
    if (!navigator.geolocation) {
      alert("Your browser does not support location access.");
      return;
    }
    locateBtn.disabled = true;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        locateBtn.disabled = false;
        const here = L.latLng(pos.coords.latitude, pos.coords.longitude);
        lastUserLatLng = here;
        const icon = L.divIcon({ className: "user-dot", iconSize: [16, 16], iconAnchor: [8, 8] });
        if (liveUserMarker) liveUserMarker.setLatLng(here);
        else liveUserMarker = L.marker(here, { icon, interactive: false }).addTo(detailMap);
        detailMap.flyTo(here, 15, { duration: 0.7 });
      },
      () => {
        locateBtn.disabled = false;
        alert("Please allow location permission in your browser.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
}

/* --------------------------------------------------------- QUICK ADD STOP (+) */

function setQuickPendingPoint(latlng) {
  quickPendingLatLng = latlng;
  if (quickPendingMarker) {
    quickPendingMarker.setLatLng(latlng);
  } else {
    quickPendingMarker = L.marker(latlng, { opacity: 0.9, draggable: true }).addTo(detailMap);
    quickPendingMarker.on("dragend", async () => {
      const moved = quickPendingMarker.getLatLng();
      quickPendingLatLng = moved;
      document.getElementById("quick-stop-coords").textContent =
        `Selected: ${moved.lat.toFixed(4)}, ${moved.lng.toFixed(4)}`;
      if (typeof reverseGeocode === "function") {
        const label = await reverseGeocode(moved.lat, moved.lng);
        document.getElementById("quick-stop-name").value = label.split(",")[0];
      }
    });
  }
  document.getElementById("quick-stop-coords").textContent =
    `Selected: ${latlng.lat.toFixed(4)}, ${latlng.lng.toFixed(4)}`;
  document.getElementById("quick-stop-save-btn").disabled = false;
}

function closeQuickAddStop() {
  quickAddOpen = false;
  quickPendingLatLng = null;
  if (quickPendingMarker && detailMap) {
    detailMap.removeLayer(quickPendingMarker);
    quickPendingMarker = null;
  }
  document.getElementById("quick-add-stop").style.display = "none";
  document.getElementById("quick-stop-search").value = "";
  document.getElementById("quick-stop-name").value = "";
  document.getElementById("quick-stop-day").value = "";
  document.getElementById("quick-stop-desc").value = "";
  document.getElementById("quick-stop-coords").textContent =
    "No location selected yet — search above or click on the map.";
  document.getElementById("quick-stop-save-btn").disabled = true;
}

function setupQuickAddStop() {
  const user = getUser();
  const isOwner = user && currentTrip && user.userId === currentTrip.ownerId;
  const toggleBtn = document.getElementById("toggle-add-stop-btn");
  const panel = document.getElementById("quick-add-stop");
  if (!isOwner || !toggleBtn || !panel) return;

  toggleBtn.style.display = "inline-flex";
  if (window.lucide) lucide.createIcons();

  toggleBtn.addEventListener("click", () => {
    if (quickAddOpen) closeQuickAddStop();
    else {
      quickAddOpen = true;
      panel.style.display = "block";
      document.getElementById("quick-stop-search").focus();
    }
  });

  document.getElementById("quick-stop-cancel-btn").addEventListener("click", closeQuickAddStop);

  // Clicking on the map while the quick-add panel is open drops a draggable pin
  detailMap.on("click", async (e) => {
    if (!quickAddOpen || isNavigating) return;
    setQuickPendingPoint(e.latlng);
    if (typeof reverseGeocode === "function") {
      const label = await reverseGeocode(e.latlng.lat, e.latlng.lng);
      const nameInput = document.getElementById("quick-stop-name");
      if (!nameInput.value.trim()) nameInput.value = label.split(",")[0];
    }
  });

  // Search box autocomplete (with Nominatim fallback on click/Enter)
  if (typeof attachGeocodeAutocomplete === "function") {
    attachGeocodeAutocomplete(
      document.getElementById("quick-stop-search"),
      document.getElementById("quick-stop-search-list"),
      (result) => {
        const latlng = L.latLng(result.lat, result.lon);
        detailMap.flyTo(latlng, 13, { duration: 0.6 });
        setQuickPendingPoint(latlng);
        const nameInput = document.getElementById("quick-stop-name");
        if (!nameInput.value.trim()) nameInput.value = result.displayName.split(",")[0];
        document.getElementById("quick-stop-search").value = result.displayName;
      }
    );
  }

  document.getElementById("quick-stop-save-btn").addEventListener("click", async (e) => {
    const name = document.getElementById("quick-stop-name").value.trim();
    if (!name) { alert("Give this stop a name first."); return; }
    if (!quickPendingLatLng) { alert("Search a place or click on the map first."); return; }

    const saveBtn = e.currentTarget;
    saveBtn.disabled = true;
    saveBtn.textContent = "Saving…";

    const payload = {
      name,
      latitude: quickPendingLatLng.lat,
      longitude: quickPendingLatLng.lng,
      description: document.getElementById("quick-stop-desc").value.trim(),
      stopOrder: currentTrip.stops.length + 1,
      dayNumber: document.getElementById("quick-stop-day").value
        ? Number(document.getElementById("quick-stop-day").value)
        : null,
    };

    try {
      const saved = await Api.addStop(currentTrip.id, payload);
      currentTrip.stops.push(saved);
      document.getElementById("stat-stops").textContent = currentTrip.stops.length;
      renderStops(currentTrip.stops);
      await drawTripRoute(currentTrip.stops);
      document.querySelector(".nearby-panel").style.display = "block";
      if (!document.getElementById("nearby-category-bar").children.length) renderNearbyCategoryBar();
      closeQuickAddStop();
    } catch (err) {
      alert(err.message);
      saveBtn.disabled = false;
    } finally {
      saveBtn.textContent = "Add stop";
    }
  });
}

/* ---------------------------------------------------------------- NEARBY PLACES */

function renderNearbyCategoryBar() {
  const bar = document.getElementById("nearby-category-bar");
  bar.innerHTML = Object.entries(PLACE_CATEGORIES)
    .map(
      ([key, cat]) => `<button type="button" class="category-chip" data-cat="${key}">
        <svg data-lucide="${cat.icon}"></svg>${cat.label}
      </button>`
    )
    .join("");
  if (window.lucide) lucide.createIcons();

  bar.querySelectorAll(".category-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const key = chip.dataset.cat;
      const isActive = chip.classList.contains("active");
      bar.querySelectorAll(".category-chip").forEach((c) => c.classList.remove("active"));
      nearbyMarkerLayer.clearLayers();

      if (isActive) {
        activeNearbyCategory = null;
        document.getElementById("nearby-list").innerHTML = "";
        return;
      }
      chip.classList.add("active");
      activeNearbyCategory = key;
      loadNearbyForCategory(key);
    });
  });
}

async function loadNearbyForCategory(categoryKey) {
  const listEl = document.getElementById("nearby-list");
  listEl.innerHTML = `<li class="nearby-empty"><span class="spinner"></span> Searching OpenStreetMap…</li>`;

  const places = await findNearbyAlongStops(currentTrip.stops, 2500, categoryKey);

  if (activeNearbyCategory !== categoryKey) return; // user switched category while this was loading

  if (places === null) {
    listEl.innerHTML = `<li class="nearby-empty">The free places services are busy or unreachable right now. Wait a moment and click the category again.</li>`;
    return;
  }

  if (!places.length) {
    listEl.innerHTML = `<li class="nearby-empty">No ${PLACE_CATEGORIES[categoryKey].label.toLowerCase()} found nearby in OpenStreetMap's data for this area.</li>`;
    return;
  }

  const icon = PLACE_CATEGORIES[categoryKey].icon;
  const sortedPlaces = places
    .map((p) => {
      const nearestStop = currentTrip.stops.reduce((best, s) => {
        const d = haversineKm(p.lat, p.lon, s.latitude, s.longitude);
        return d < best ? d : best;
      }, Infinity);
      return { ...p, nearestStop };
    })
    .sort((a, b) => a.nearestStop - b.nearestStop)
    .slice(0, 20);

  listEl.innerHTML = sortedPlaces
    .map(
      (p) => `
      <li class="nearby-item">
        <div class="nearby-icon"><svg data-lucide="${icon}"></svg></div>
        <div class="nearby-info">
          <strong>${escapeHtml(p.name)}</strong>
          <span>${p.nearestStop.toFixed(1)} km from nearest stop</span>
        </div>
      </li>`
    )
    .join("");
  if (window.lucide) lucide.createIcons();

  nearbyMarkerLayer.clearLayers();
  sortedPlaces.forEach((p) => {
    L.circleMarker([p.lat, p.lon], { radius: 6, color: "#a8512f", fillColor: "#a8512f", fillOpacity: 0.85, weight: 1 })
      .bindPopup(`<strong>${escapeHtml(p.name)}</strong><br>${p.nearestStop.toFixed(1)} km away`)
      .addTo(nearbyMarkerLayer);
  });
}

function setupTrafficToggle() {
  const btn = document.getElementById("traffic-toggle-btn");
  if (!btn || !detailMap) return;

  btn.addEventListener("click", () => {
    const key = (window.WAYPOINT_CONFIG && window.WAYPOINT_CONFIG.TOMTOM_API_KEY) || "";
    if (!key) {
      alert(
        "Live traffic needs a free TomTom API key.\n\n" +
        "1. Sign up free at developer.tomtom.com\n" +
        "2. Copy your key\n" +
        "3. Paste it into road-trip-frontend/js/config.js -> TOMTOM_API_KEY"
      );
      return;
    }

    trafficEnabled = !trafficEnabled;
    btn.classList.toggle("active", trafficEnabled);

    if (trafficEnabled) {
      if (!trafficLayer) {
        trafficLayer = L.tileLayer(
          `https://{s}.api.tomtom.com/traffic/map/4/tile/flow/relative0/{z}/{x}/{y}.png?key=${encodeURIComponent(key)}`,
          { subdomains: "abcd", opacity: 0.78, maxZoom: 18 }
        );
      }
      trafficLayer.addTo(detailMap);
    } else if (trafficLayer) {
      detailMap.removeLayer(trafficLayer);
    }
  });
}

function updateFuelDistance(km) {
  const input = document.getElementById("fuel-distance");
  if (!input || km == null || Number.isNaN(Number(km))) return;
  input.value = Number(km).toFixed(1);
  recalcFuelCost();
}

function recalcFuelCost() {
  const d = Number(document.getElementById("fuel-distance").value) || 0;
  const m = Number(document.getElementById("fuel-mileage").value) || 15;
  const p = Number(document.getElementById("fuel-price").value) || 102;
  const ppl = Math.max(1, Math.round(Number(document.getElementById("fuel-people").value) || 1));

  localStorage.setItem("waypoint_fuel_prefs", JSON.stringify({ m, p, ppl }));

  const liters = d > 0 ? d / m : 0;
  const total = liters * p;
  const perPerson = total / ppl;

  document.getElementById("fuel-calc-result").innerHTML = d > 0
    ? `<span><strong>${liters.toFixed(1)} L</strong> fuel</span>` +
      `<span><strong>₹${Math.round(total).toLocaleString("en-IN")}</strong> total</span>` +
      (ppl > 1 ? `<span><strong>₹${Math.round(perPerson).toLocaleString("en-IN")}</strong> / person</span>` : "")
    : `<span class="field-hint" style="margin:0;">Enter a distance or add 2+ stops to estimate cost.</span>`;
}

function setupFuelCalculator(initialKm) {
  const box = document.getElementById("fuel-calc");
  if (!box) return;
  box.style.display = "block";

  let prefs = { m: 15, p: 102, ppl: 1 };
  try {
    const saved = JSON.parse(localStorage.getItem("waypoint_fuel_prefs") || "null");
    if (saved) prefs = { ...prefs, ...saved };
  } catch { /* ignore */ }

  document.getElementById("fuel-distance").value = initialKm != null ? Number(initialKm).toFixed(1) : "";
  document.getElementById("fuel-mileage").value = prefs.m;
  document.getElementById("fuel-price").value = prefs.p;
  document.getElementById("fuel-people").value = prefs.ppl;

  ["fuel-distance", "fuel-mileage", "fuel-price", "fuel-people"].forEach((id) => {
    document.getElementById(id).addEventListener("input", recalcFuelCost);
  });
  recalcFuelCost();
}

async function persistStopOrder() {
  if (!currentTrip) return;
  try {
    await Promise.all(
      currentTrip.stops.map((s, idx) =>
        Api.updateStop(currentTrip.id, s.id, {
          name: s.name,
          latitude: s.latitude,
          longitude: s.longitude,
          description: s.description || "",
          stopOrder: idx + 1,
          dayNumber: s.dayNumber ?? null,
        })
      )
    );
    currentTrip.stops.forEach((s, idx) => { s.stopOrder = idx + 1; });
    renderStops(currentTrip.stops);
    await drawTripRoute(currentTrip.stops);
  } catch (err) {
    alert("Could not save new stop order: " + err.message);
  }
}

function renderStops(stops) {
  const el = document.getElementById("stop-list");
  if (!stops.length) {
    el.innerHTML = `<p>No stops added to this trip yet.</p>`;
    return;
  }
  const user = getUser();
  const isOwner = user && currentTrip && user.userId === currentTrip.ownerId;

  el.innerHTML = stops
    .map((s, i) => {
      const photos = s.photos && s.photos.length
        ? s.photos
        : (s.photoUrls || []).map((url) => ({ id: null, url }));
      const galleryHtml = photos.length
        ? `<div class="stop-gallery">${photos
            .map(
              (ph) => `
              <div class="stop-photo-wrap">
                <img src="${escapeHtml(ph.url)}" alt="${escapeHtml(s.name)}" loading="lazy" onerror="this.parentElement.remove()" />
                ${isOwner && ph.id ? `<button type="button" class="photo-del-btn" data-stop-id="${s.id}" data-photo-id="${ph.id}" title="Remove photo">&times;</button>` : ""}
              </div>`
            )
            .join("")}</div>`
        : "";

      return `
      <li class="stop-item${isOwner ? " draggable-stop" : ""}" data-idx="${i}" ${isOwner ? 'draggable="true"' : ""}>
        ${isOwner ? `<span class="drag-handle" title="Drag to reorder">&#8942;&#8942;</span>` : ""}
        <div class="stop-num">${i + 1}</div>
        <div style="flex:1;min-width:0;">
          ${s.dayNumber ? `<div class="stop-day">Day ${s.dayNumber}</div>` : ""}
          <h4>${escapeHtml(s.name)}</h4>
          <p style="margin:0;">${escapeHtml(s.description ?? "")}</p>
          ${galleryHtml}
          ${isOwner ? `<button type="button" class="btn-link add-photo-btn" data-stop-id="${s.id}" data-idx="${i}">+ Add photo URL</button>` : ""}
        </div>
        ${isOwner ? `
          <div class="stop-actions">
            <button type="button" class="icon-btn icon-btn-sm move-up-btn" data-idx="${i}" ${i === 0 ? "disabled" : ""} title="Move up">&uarr;</button>
            <button type="button" class="icon-btn icon-btn-sm move-down-btn" data-idx="${i}" ${i === stops.length - 1 ? "disabled" : ""} title="Move down">&darr;</button>
            <button type="button" class="icon-btn icon-btn-sm stop-delete-btn" data-stop-id="${s.id}" data-idx="${i}" title="Delete stop" aria-label="Delete stop"><svg data-lucide="trash-2"></svg></button>
          </div>` : ""}
      </li>`;
    })
    .join("");
  if (window.lucide) lucide.createIcons();

  if (!isOwner) return;

  // Delete stop
  el.querySelectorAll(".stop-delete-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const stopId = Number(btn.dataset.stopId);
      const idx = Number(btn.dataset.idx);
      if (!confirm("Delete this stop from the trip?")) return;
      btn.disabled = true;
      try {
        await Api.deleteStop(currentTrip.id, stopId);
        currentTrip.stops.splice(idx, 1);
        document.getElementById("stat-stops").textContent = currentTrip.stops.length;
        renderStops(currentTrip.stops);
        await drawTripRoute(currentTrip.stops);
        if (!currentTrip.stops.length) {
          document.querySelector(".nearby-panel").style.display = "none";
        }
      } catch (err) {
        btn.disabled = false;
        alert(err.message);
      }
    });
  });

  // Up / down reorder buttons (easy on mobile too!)
  el.querySelectorAll(".move-up-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const i = Number(btn.dataset.idx);
      if (i <= 0) return;
      [currentTrip.stops[i - 1], currentTrip.stops[i]] = [currentTrip.stops[i], currentTrip.stops[i - 1]];
      await persistStopOrder();
    });
  });
  el.querySelectorAll(".move-down-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const i = Number(btn.dataset.idx);
      if (i >= currentTrip.stops.length - 1) return;
      [currentTrip.stops[i], currentTrip.stops[i + 1]] = [currentTrip.stops[i + 1], currentTrip.stops[i]];
      await persistStopOrder();
    });
  });

  // HTML5 drag-and-drop reorder
  el.querySelectorAll(".stop-item[draggable='true']").forEach((item) => {
    item.addEventListener("dragstart", (e) => {
      dragSourceIdx = Number(item.dataset.idx);
      item.classList.add("dragging");
      e.dataTransfer.effectAllowed = "move";
    });
    item.addEventListener("dragend", () => {
      item.classList.remove("dragging");
      el.querySelectorAll(".stop-item").forEach((n) => n.classList.remove("drag-over"));
    });
    item.addEventListener("dragover", (e) => {
      e.preventDefault();
      item.classList.add("drag-over");
    });
    item.addEventListener("dragleave", () => item.classList.remove("drag-over"));
    item.addEventListener("drop", async (e) => {
      e.preventDefault();
      item.classList.remove("drag-over");
      const targetIdx = Number(item.dataset.idx);
      if (dragSourceIdx === null || dragSourceIdx === targetIdx) return;
      const [moved] = currentTrip.stops.splice(dragSourceIdx, 1);
      currentTrip.stops.splice(targetIdx, 0, moved);
      dragSourceIdx = null;
      await persistStopOrder();
    });
  });

  // Add photo URL
  el.querySelectorAll(".add-photo-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const stopId = Number(btn.dataset.stopId);
      const idx = Number(btn.dataset.idx);
      const url = prompt("Paste a direct image URL (https://…):");
      if (!url || !url.trim()) return;
      if (!/^https?:\/\//i.test(url.trim())) {
        alert("Please enter a valid http:// or https:// image URL.");
        return;
      }
      try {
        const saved = await Api.addPhoto(stopId, url.trim());
        const stop = currentTrip.stops[idx];
        stop.photos = stop.photos || [];
        stop.photos.push(saved);
        stop.photoUrls = stop.photoUrls || [];
        stop.photoUrls.push(saved.url);
        renderStops(currentTrip.stops);
      } catch (err) {
        alert(err.message);
      }
    });
  });

  // Delete photo
  el.querySelectorAll(".photo-del-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const stopId = Number(btn.dataset.stopId);
      const photoId = Number(btn.dataset.photoId);
      if (!confirm("Remove this photo?")) return;
      try {
        await Api.deletePhoto(stopId, photoId);
        const stop = currentTrip.stops.find((st) => st.id === stopId);
        if (stop) {
          stop.photos = (stop.photos || []).filter((p) => p.id !== photoId);
          stop.photoUrls = stop.photos.map((p) => p.url);
        }
        renderStops(currentTrip.stops);
      } catch (err) {
        alert(err.message);
      }
    });
  });
}

async function renderComments(tripId) {
  const list = document.getElementById("comment-list");
  const user = getUser();
  try {
    const comments = await Api.listComments(tripId);
    list.innerHTML = comments.length
      ? comments
          .map((c) => {
            const isMine = user && c.userId && user.userId === c.userId;
            return `
        <div class="comment-item" data-comment-id="${c.id}">
          <div class="comment-meta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <span><strong>${escapeHtml(c.userName)}</strong> &middot; ${new Date(c.createdAt).toLocaleDateString()}</span>
            ${isMine ? `<span class="comment-actions">
              <button type="button" class="btn-link edit-comment-btn" data-id="${c.id}">Edit</button>
              <button type="button" class="btn-link danger delete-comment-btn" data-id="${c.id}">Delete</button>
            </span>` : ""}
          </div>
          <div class="comment-text">${escapeHtml(c.content)}</div>
        </div>`;
          })
          .join("")
      : `<p>No comments yet.</p>`;

    list.querySelectorAll(".delete-comment-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("Delete your comment?")) return;
        try {
          await Api.deleteComment(tripId, Number(btn.dataset.id));
          renderComments(tripId);
        } catch (err) {
          alert(err.message);
        }
      });
    });

    list.querySelectorAll(".edit-comment-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cid = Number(btn.dataset.id);
        const item = list.querySelector(`.comment-item[data-comment-id="${cid}"]`);
        const textEl = item.querySelector(".comment-text");
        const original = textEl.textContent;
        textEl.innerHTML = `
          <textarea class="edit-comment-input" rows="2" style="margin:6px 0;">${escapeHtml(original)}</textarea>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-primary btn-sm save-comment-btn">Save</button>
            <button type="button" class="btn btn-text btn-sm cancel-comment-btn">Cancel</button>
          </div>`;
        textEl.querySelector(".cancel-comment-btn").addEventListener("click", () => {
          textEl.textContent = original;
        });
        textEl.querySelector(".save-comment-btn").addEventListener("click", async () => {
          const content = textEl.querySelector(".edit-comment-input").value.trim();
          if (!content) return;
          try {
            await Api.updateComment(tripId, cid, { content });
            renderComments(tripId);
          } catch (err) {
            alert(err.message);
          }
        });
      });
    });
  } catch (err) {
    list.innerHTML = `<p>${escapeHtml(err.message)}</p>`;
  }
}

function renderCommentForm(tripId) {
  const wrap = document.getElementById("comment-form-wrap");
  if (!isLoggedIn()) {
    wrap.innerHTML = `<p><a href="login.html">Log in</a> to leave a comment.</p>`;
    return;
  }
  wrap.innerHTML = `
    <form id="comment-form" style="margin-bottom:20px;">
      <div class="field"><textarea id="comment-input" placeholder="Share a tip, a question, anything useful for other travelers…" required></textarea></div>
      <button type="submit" class="btn btn-primary btn-sm">Post comment</button>
    </form>
  `;
  document.getElementById("comment-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = document.getElementById("comment-input");
    const submitBtn = e.currentTarget.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    try {
      await Api.addComment(tripId, { content: input.value.trim() });
      input.value = "";
      renderComments(tripId);
    } catch (err) {
      alert(err.message);
    } finally {
      submitBtn.disabled = false;
    }
  });
}

function renderRatingWidget(tripId) {
  const wrap = document.getElementById("rating-widget-wrap");
  if (!isLoggedIn()) {
    wrap.innerHTML = `<p><a href="login.html">Log in</a> to rate this trip.</p>`;
    return;
  }
  wrap.innerHTML = `
    <div class="rating-widget" id="stars"></div>
    <p class="field-hint">Click a star to submit your rating.</p>
  `;
  const starsEl = document.getElementById("stars");
  starsEl.innerHTML = [1, 2, 3, 4, 5]
    .map((n) => `<button type="button" class="star-btn" data-score="${n}">&#9733;</button>`)
    .join("");

  starsEl.querySelectorAll(".star-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const score = Number(btn.dataset.score);
      try {
        const summary = await Api.rateTrip(tripId, score);
        document.getElementById("stat-rating").textContent = summary.averageScore?.toFixed(1) ?? "—";
        starsEl.querySelectorAll(".star-btn").forEach((b) => {
          b.classList.toggle("filled", Number(b.dataset.score) <= score);
        });
      } catch (err) {
        alert(err.message);
      }
    });
  });
}

async function loadTrip() {
  const id = getTripIdFromUrl();
  if (!id || !/^\d+$/.test(id)) {
    document.getElementById("loading").innerHTML = `<div class="empty-state">Invalid or missing trip ID. <a href="index.html">Back to Browse</a></div>`;
    return;
  }

  try {
    const trip = await Api.getTrip(id);
    currentTrip = trip;

    document.getElementById("trip-title").textContent = trip.title;
    document.getElementById("trip-owner").textContent = "Planned by " + trip.ownerName;
    document.getElementById("trip-route").textContent =
      `${trip.startLocation ?? "?"} → ${trip.endLocation ?? "?"}`;
    document.getElementById("trip-tags").innerHTML = (trip.tags || [])
      .map((t) => `<span class="tag-pill">${escapeHtml(t)}</span>`)
      .join("");
    // Apply the trip's own cover photo as the scenic page backdrop & header!
    const tripCover = (trip.stops || [])
      .flatMap((s) => (s.photos && s.photos.length ? s.photos.map((p) => p.url) : s.photoUrls || []))
      .find(Boolean);
    if (tripCover) {
      const headerEl = document.querySelector(".detail-header");
      const backdropEl = document.getElementById("detail-backdrop");
      if (headerEl) {
        headerEl.style.backgroundImage =
          `linear-gradient(180deg, rgba(8, 13, 17, 0.62), rgba(8, 13, 17, 0.92)), url('${tripCover}')`;
      }
      if (backdropEl) {
        backdropEl.style.backgroundImage =
          `linear-gradient(180deg, rgba(8, 13, 17, 0.8), rgba(8, 13, 17, 0.93)), url('${tripCover}')`;
      }
    }
    document.getElementById("trip-description").textContent = trip.description || "No description provided.";
    document.getElementById("stat-duration").textContent = trip.durationDays ?? "—";
    document.getElementById("stat-distance").textContent = trip.totalDistanceKm ?? "—";
    document.getElementById("stat-rating").textContent = trip.averageRating ? trip.averageRating.toFixed(1) : "—";
    document.getElementById("stat-stops").textContent = trip.stops.length;
    document.getElementById("stat-visibility").textContent = trip.visibility;

    const shareBtn = document.getElementById("share-btn");
    if (shareBtn) {
      shareBtn.addEventListener("click", async () => {
        const url = window.location.href;
        try {
          if (navigator.share) {
            await navigator.share({ title: trip.title, text: `${trip.title} on Waypoint`, url });
            return;
          }
        } catch { /* user cancelled native share, fall back to copy */ }
        try {
          await navigator.clipboard.writeText(url);
          const orig = shareBtn.innerHTML;
          shareBtn.textContent = "✓ Link copied";
          setTimeout(() => {
            shareBtn.innerHTML = orig;
            if (window.lucide) lucide.createIcons();
          }, 1800);
        } catch {
          prompt("Copy this trip link:", url);
        }
      });
    }

    const user = getUser();
    if (user) {
      const dupBtn = document.getElementById("duplicate-btn");
      dupBtn.style.display = "inline-flex";
      dupBtn.addEventListener("click", async () => {
        dupBtn.disabled = true;
        dupBtn.textContent = "Copying…";
        try {
          const copy = await Api.duplicateTrip(trip.id);
          window.location.href = `trip-detail.html?id=${copy.id}`;
        } catch (err) {
          dupBtn.disabled = false;
          dupBtn.innerHTML = `<svg data-lucide="copy"></svg>Duplicate trip`;
          if (window.lucide) lucide.createIcons();
          alert(err.message);
        }
      });
    }
    if (user && user.userId === trip.ownerId) {
      document.getElementById("owner-actions").style.display = "inline-flex";
      document.getElementById("edit-link").href = `create-trip.html?edit=${trip.id}`;
      document.getElementById("delete-btn").addEventListener("click", async () => {
        if (!confirm("Delete this trip permanently?")) return;
        try {
          await Api.deleteTrip(trip.id);
          window.location.href = "my-trips.html";
        } catch (err) {
          alert(err.message);
        }
      });
    }

    // The map container must be VISIBLE before Leaflet measures it, otherwise
    // it initialises at 0x0 and renders grey/misaligned. So reveal first.
    document.getElementById("loading").style.display = "none";
    document.getElementById("trip-content").style.display = "block";

    setupFuelCalculator(trip.totalDistanceKm);
    await renderMap(trip.stops);
    setupTrafficToggle();
    setupLiveTrackingButton();
    setupQuickAddStop();
    renderStops(trip.stops);
    renderCommentForm(trip.id);
    renderComments(trip.id);
    renderRatingWidget(trip.id);
    if (trip.stops.length) renderNearbyCategoryBar();
    else document.querySelector(".nearby-panel").style.display = "none";

    if (detailMap) detailMap.invalidateSize();
  } catch (err) {
    document.getElementById("loading").innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
  }
}

document.addEventListener("DOMContentLoaded", loadTrip);